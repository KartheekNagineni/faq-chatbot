"""Saves questions and ratings, so the store can see which FAQs are missing.

Set DATABASE_URL to a Postgres address, or to sqlite:///file.db to try it locally.
Without it, nothing is saved and the chat still works.
"""

import os
import sqlite3
import time
from contextlib import contextmanager

KEEP_DAYS = 90
DAY = 24 * 60 * 60

SCHEMA = """
CREATE TABLE IF NOT EXISTS answers (
    id TEXT PRIMARY KEY,
    created_at BIGINT NOT NULL,
    question TEXT NOT NULL,
    question_en TEXT NOT NULL,
    answer TEXT NOT NULL,
    answered INTEGER NOT NULL,
    helpful INTEGER
)
"""

_ready_for = None


def database_url():
    return os.getenv("DATABASE_URL", "").strip()


def is_enabled():
    return bool(database_url())


@contextmanager
def _database():
    """Yields a function that runs one statement. Commits when the block succeeds."""
    global _ready_for
    url = database_url()
    is_sqlite = url.startswith("sqlite:///")
    if is_sqlite:
        connection = sqlite3.connect(url.removeprefix("sqlite:///"), timeout=5)
    else:
        import psycopg

        connection = psycopg.connect(url, connect_timeout=5)

    def run(sql, *values):
        return connection.execute(sql if is_sqlite else sql.replace("?", "%s"), values)

    try:
        with connection:
            if _ready_for != url:
                run(SCHEMA)
                _ready_for = url
            yield run
    finally:
        connection.close()


def save_answer(answer_id, question, question_en, answer, answered):
    now = int(time.time())
    with _database() as run:
        run("DELETE FROM answers WHERE created_at < ?", now - KEEP_DAYS * DAY)
        run(
            "INSERT INTO answers (id, created_at, question, question_en, answer, answered) "
            "VALUES (?, ?, ?, ?, ?, ?)",
            answer_id, now, question, question_en, answer, int(answered),
        )


def save_rating(answer_id, helpful):
    """Returns False if there is no such answer."""
    with _database() as run:
        result = run("UPDATE answers SET helpful = ? WHERE id = ?", int(helpful), answer_id)
        return result.rowcount > 0


def get_insights(days=30):
    since = int(time.time()) - days * DAY
    with _database() as run:
        total, unanswered, helpful, unhelpful = run(
            "SELECT COUNT(*), COALESCE(SUM(1 - answered), 0), COALESCE(SUM(helpful), 0), "
            "COALESCE(SUM(1 - helpful), 0) FROM answers WHERE created_at >= ?",
            since,
        ).fetchone()
        missing = run(
            "SELECT MAX(question_en), COUNT(*), MAX(created_at) FROM answers "
            "WHERE created_at >= ? AND answered = 0 GROUP BY LOWER(question_en) "
            "ORDER BY COUNT(*) DESC, MAX(created_at) DESC LIMIT 100",
            since,
        ).fetchall()
        disliked = run(
            "SELECT question, answer, created_at FROM answers "
            "WHERE created_at >= ? AND helpful = 0 ORDER BY created_at DESC LIMIT 100",
            since,
        ).fetchall()

    return {
        "days": days,
        "questions": total,
        "unanswered": unanswered,
        "helpful": helpful,
        "unhelpful": unhelpful,
        "missing_faqs": [
            {"question": q, "count": count, "last_asked": last} for q, count, last in missing
        ],
        "disliked_answers": [
            {"question": q, "answer": a, "asked": asked} for q, a, asked in disliked
        ],
    }
