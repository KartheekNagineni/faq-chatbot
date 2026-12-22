import logging
import os
from pathlib import Path
from typing import List, Literal

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from groq import GroqError
from pydantic import BaseModel, Field

from services.chat import ChatUnavailable, get_answer

logger = logging.getLogger("uvicorn.error")

FRONTEND_DIR = Path(__file__).parent.parent / "frontend"
DEFAULT_ORIGINS = "https://resilient-lolly-285ab4.netlify.app"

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


class Message(BaseModel):
    # Not "system": visitors must not be able to replace the bot's instructions.
    role: Literal["user", "assistant"]
    content: str = Field(max_length=8000)


class ChatRequest(BaseModel):
    question: str = Field(min_length=1, max_length=500)
    history: List[Message] = Field(default=[], max_length=50)


@app.get("/health")
def health():
    return {"status": "running"}


@app.post("/api/chat")
async def chat(req: ChatRequest):
    question = req.question.strip()
    if not question:
        raise HTTPException(status_code=422, detail="Please enter a question.")

    try:
        answer = await get_answer(question, [m.model_dump() for m in req.history])
    except (ChatUnavailable, GroqError) as err:
        logger.error("Chat request failed: %s", err)
        raise HTTPException(
            status_code=503,
            detail="The assistant is unavailable right now. Please try again in a moment.",
        )

    return {"answer": answer}


if FRONTEND_DIR.is_dir():
    # Running from the full repository: serve the chat page at "/".
    app.mount("/", StaticFiles(directory=FRONTEND_DIR, html=True), name="frontend")
else:

    @app.get("/")
    def root():
        return {"message": "FAQ Chatbot API Running"}
