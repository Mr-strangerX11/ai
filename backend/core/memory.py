"""
Two-layer memory:
  1. ChromaDB  — vector search over past conversations and facts
  2. SQLite    — structured key/value facts via SQLAlchemy (db.models.Memory)
"""

import json
from pathlib import Path

import chromadb
from chromadb.utils import embedding_functions
from sqlalchemy.orm import Session

from config import get_settings
from db.models import Memory

settings = get_settings()


class MemoryStore:
    def __init__(self):
        self._chroma_client = chromadb.PersistentClient(
            path=str(settings.memory_dir)
        )
        ef = embedding_functions.DefaultEmbeddingFunction()
        self._facts = self._chroma_client.get_or_create_collection(
            "facts", embedding_function=ef
        )
        self._convos = self._chroma_client.get_or_create_collection(
            "conversations", embedding_function=ef
        )

    # ── Vector memory ────────────────────────────────────────────────

    def add_conversation(self, session_id: str, role: str, text: str) -> None:
        doc_id = f"{session_id}_{role}_{hash(text) & 0xFFFFFF}"
        self._convos.upsert(
            ids=[doc_id],
            documents=[text],
            metadatas=[{"session": session_id, "role": role}],
        )

    def search_conversations(self, query: str, n: int = 5) -> list[str]:
        results = self._convos.query(query_texts=[query], n_results=n)
        docs = results.get("documents", [[]])[0]
        return docs

    def add_fact(self, key: str, value: str, category: str = "fact") -> None:
        self._facts.upsert(
            ids=[key],
            documents=[f"{key}: {value}"],
            metadatas=[{"category": category, "key": key, "value": value}],
        )

    def search_facts(self, query: str, n: int = 5) -> list[dict]:
        results = self._facts.query(query_texts=[query], n_results=n)
        metas = results.get("metadatas", [[]])[0]
        return metas

    # ── Structured (SQLite) memory ───────────────────────────────────

    def save_to_db(
        self, db: Session, category: str, key: str, value: str, user_id: int | None = None
    ) -> None:
        existing = (
            db.query(Memory)
            .filter(Memory.key == key, Memory.user_id == user_id)
            .first()
        )
        if existing:
            existing.value = value
            existing.category = category
        else:
            db.add(Memory(user_id=user_id, category=category, key=key, value=value))
        db.commit()
        # Also index in vector store
        self.add_fact(key, value, category)

    def load_from_db(self, db: Session, user_id: int | None = None) -> list[dict]:
        rows = db.query(Memory).filter(Memory.user_id == user_id).all()
        return [{"category": r.category, "key": r.key, "value": r.value} for r in rows]

    def format_for_prompt(self, db: Session, user_id: int | None = None) -> str:
        memories = self.load_from_db(db, user_id)
        if not memories:
            return ""
        lines = [f"- [{m['category']}] {m['key']}: {m['value']}" for m in memories]
        return "Known facts about user:\n" + "\n".join(lines)


# Singleton
_store: MemoryStore | None = None


def get_memory_store() -> MemoryStore:
    global _store
    if _store is None:
        _store = MemoryStore()
    return _store
