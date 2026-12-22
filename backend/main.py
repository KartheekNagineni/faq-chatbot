import json
import logging
import os
import re
import secrets
import time
import uuid
from pathlib import Path
from typing import List, Literal, Optional

from fastapi import FastAPI, Header, HTTPException, Request
from fastapi.concurrency import run_in_threadpool
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from fastapi.staticfiles import StaticFiles
from groq import GroqError, RateLimitError
from pydantic import BaseModel, Field, field_validator

from services import storage
from services.chat import LANGUAGES, ChatUnavailable, stream_answer, translate_texts
from services.limits import RateLimiter, visitor_id

logger = logging.getLogger("uvicorn.error")

FRONTEND_DIR = Path(__file__).parent.parent / "frontend"
DEFAULT_ORIGINS = "https://resilient-lolly-285ab4.netlify.app"

chat_limit = RateLimiter(
    per_minute=int(os.getenv("CHAT_LIMIT_PER_MINUTE", "5")),
    per_day=int(os.getenv("CHAT_LIMIT_PER_DAY", "30")),
)
translate_limit = RateLimiter(per_minute=10, per_day=40)
feedback_limit = RateLimiter(per_minute=20, per_day=200)
insights_limit = RateLimiter(per_minute=5, per_day=100)

app = FastAPI(title="FAQ Chatbot")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        origin.strip()
        for origin in os.getenv("ALLOWED_ORIGINS", DEFAULT_ORIGINS).split(",")
        if origin.strip()
    ],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


Language = Literal[tuple(LANGUAGES)]


class Message(BaseModel):
    # Not "system": visitors must not be able to replace the bot's instructions.
    role: Literal["user", "assistant"]
    content: str = Field(max_length=8000)


class ChatRequest(BaseModel):
    question: str = Field(min_length=1, max_length=500)
    history: List[Message] = Field(default=[], max_length=50)
    # Set when the customer picked a language in the page's menu.
    language: Optional[Language] = None


class TranslateRequest(BaseModel):
    texts: List[str] = Field(min_length=1, max_length=20)
    language: Language

    @field_validator("texts")
    @classmethod
    def not_too_long(cls, texts):
        if sum(map(len, texts)) > 4000:
            raise ValueError("The texts are too long.")
        return texts


class Feedback(BaseModel):
    id: uuid.UUID
    helpful: bool


def check_limit(limiter, request):
    wait = limiter.retry_after(visitor_id(request))
    if wait:
        raise HTTPException(
            status_code=429,
            detail="Too many requests. Please try again later.",
            headers={"Retry-After": str(wait)},
        )


async def answer_events(req, request):
    """Yield {"text"} events as the answer is written, then one {"done"} event."""
    question = req.question.strip()
    if not question:
        raise HTTPException(status_code=422, detail="Please enter a question.")
    check_limit(chat_limit, request)

    history = [m.model_dump() for m in req.history]
    async for part in stream_answer(question, history, req.language):
        if isinstance(part, str):
            yield {"text": part}
            continue

        answer_id = None
        if storage.is_enabled():
            answer_id = str(uuid.uuid4())
            try:
                await run_in_threadpool(
                    storage.save_answer,
                    answer_id,
                    question,
                    part["question_en"],
                    part["answer"],
                    part["answered"],
                )
            except Exception:
                # The customer has their answer, so only the rating buttons are lost.
                logger.exception("Could not save the answer")
                answer_id = None
        yield {
            "done": True,
            "id": answer_id,
            **{key: part[key] for key in ("followups", "language", "question_language")},
        }


last_limit = {}


def chat_error(err):
    logger.error("Chat request failed: %s", err)
    if isinstance(err, RateLimitError):
        # Groq names the limit, such as "tokens per day (TPD)". The rest of its message
        # has account details, so only this part is shown.
        name = re.search(r"\b[RT]P[MD]\b", str(err))
        last_limit.update(limit=name and name[0], at=int(time.time()))
        detail = "The assistant is very busy right now. Please try again later."
    else:
        detail = "The assistant is unavailable right now. Please try again in a moment."
    return HTTPException(status_code=503, detail=detail)


@app.get("/health")
def health():
    # Render sets this to the commit it runs, which shows whether a deploy has finished.
    return {
        "status": "running",
        "version": os.getenv("RENDER_GIT_COMMIT"),
        "last_groq_limit": last_limit or None,
    }


@app.post("/api/chat")
async def chat(req: ChatRequest, request: Request):
    """The whole answer in one JSON reply."""
    answer = ""
    try:
        async for event in answer_events(req, request):
            answer += event.get("text", "")
    except (ChatUnavailable, GroqError) as err:
        raise chat_error(err)
    return {"answer": answer, "id": event["id"], "followups": event["followups"]}


@app.post("/api/chat/stream")
async def chat_stream(req: ChatRequest, request: Request):
    """The answer as server-sent events, while it is being written."""
    events = answer_events(req, request)
    try:
        # Most failures happen before the first word, and can still set the status code.
        first = await anext(events)
    except (ChatUnavailable, GroqError) as err:
        raise chat_error(err)

    def encode(event):
        return f"data: {json.dumps(event)}\n\n"

    async def body():
        yield encode(first)
        try:
            async for event in events:
                yield encode(event)
        except (ChatUnavailable, GroqError) as err:
            yield encode({"error": chat_error(err).detail})

    return StreamingResponse(
        body(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache, no-transform", "X-Accel-Buffering": "no"},
    )


@app.post("/api/translate")
async def translate(req: TranslateRequest, request: Request):
    """Earlier messages in another language, for when the customer switches."""
    check_limit(translate_limit, request)
    try:
        return {"texts": await translate_texts(req.texts, LANGUAGES[req.language])}
    except (ChatUnavailable, GroqError) as err:
        raise chat_error(err)


@app.post("/api/feedback", status_code=204)
def feedback(req: Feedback, request: Request):
    check_limit(feedback_limit, request)
    if not storage.is_enabled() or not storage.save_rating(str(req.id), req.helpful):
        raise HTTPException(status_code=404, detail="Answer not found.")


@app.get("/api/insights")
def insights(request: Request, authorization: str = Header(default="")):
    """Unanswered questions and ratings, for the store owner."""
    check_limit(insights_limit, request)
    password = os.getenv("ADMIN_PASSWORD", "")
    if not password or not storage.is_enabled():
        raise HTTPException(
            status_code=503, detail="Set DATABASE_URL and ADMIN_PASSWORD on the server first."
        )
    if not secrets.compare_digest(authorization.encode(), f"Bearer {password}".encode()):
        raise HTTPException(status_code=401, detail="Wrong password.")
    return storage.get_insights()


if FRONTEND_DIR.is_dir():
    # Running from the full repository: serve the chat page at "/".
    app.mount("/", StaticFiles(directory=FRONTEND_DIR, html=True), name="frontend")
else:

    @app.get("/")
    def root():
        return {"message": "FAQ Chatbot API Running"}
