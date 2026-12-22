import os

from dotenv import load_dotenv
from groq import AsyncGroq

from services.search import search_faq

load_dotenv()

MODEL = os.getenv("GROQ_MODEL", "openai/gpt-oss-20b")
HISTORY_LIMIT = 6

SYSTEM_PROMPT = """You are a friendly customer support assistant for an online store.

Answer using only the FAQ entries below. Keep answers to one to three short \
sentences in plain text, without Markdown. If the FAQ does not cover the question, \
say you are not sure and suggest contacting customer support. Never invent \
policies, prices or dates. You may reply to greetings and thanks normally.

FAQ:
"""

_client = None


class ChatUnavailable(Exception):
    """The AI service could not produce an answer."""


def get_client():
    global _client
    if _client is None:
        api_key = os.getenv("GROQ_API_KEY")
        if not api_key:
            raise ChatUnavailable("GROQ_API_KEY is not set")
        _client = AsyncGroq(api_key=api_key, timeout=30)
    return _client


def build_messages(user_question, history):
    faqs = search_faq(user_question)

    # A follow-up such as "how long does it take?" needs the previous question too.
    previous = [m["content"] for m in history if m["role"] == "user"]
    if previous:
        faqs += [f for f in search_faq(previous[-1], limit=3) if f not in faqs]

    faq_text = "\n\n".join(f"Q: {f['question']}\nA: {f['answer']}" for f in faqs)

    return [
        {"role": "system", "content": SYSTEM_PROMPT + (faq_text or "(no matching entries)")},
        *history[-HISTORY_LIMIT:],
        {"role": "user", "content": user_question},
    ]


async def get_answer(user_question, history):
    response = await get_client().chat.completions.create(
        model=MODEL,
        messages=build_messages(user_question, history),
        temperature=0,
        # gpt-oss models think before they answer, and that uses up tokens too.
        max_tokens=1024,
        extra_body=(
            {"reasoning_effort": "low", "include_reasoning": False}
            if "gpt-oss" in MODEL
            else None
        ),
    )

    answer = (response.choices[0].message.content or "").strip()
    if not answer:
        raise ChatUnavailable("The model returned an empty answer")
    return answer
