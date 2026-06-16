"""Memory management API — view and edit stored facts."""

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session

from core.memory import get_memory_store
from db.database import get_db
from db.models import Memory

router = APIRouter(prefix="/memory", tags=["memory"])


class FactIn(BaseModel):
    category: str = "fact"
    key: str
    value: str
    user_id: int | None = None


@router.get("/")
def list_memories(user_id: int | None = None, db: Session = Depends(get_db)):
    rows = db.query(Memory).filter(Memory.user_id == user_id).all()
    return [{"id": r.id, "category": r.category, "key": r.key, "value": r.value} for r in rows]


@router.post("/")
def add_memory(fact: FactIn, db: Session = Depends(get_db)):
    store = get_memory_store()
    store.save_to_db(db, fact.category, fact.key, fact.value, fact.user_id)
    return {"status": "saved"}


@router.delete("/{memory_id}")
def delete_memory(memory_id: int, db: Session = Depends(get_db)):
    row = db.query(Memory).filter(Memory.id == memory_id).first()
    if row:
        db.delete(row)
        db.commit()
    return {"status": "deleted"}


@router.get("/search")
def search_memory(q: str):
    store = get_memory_store()
    facts = store.search_facts(q)
    return {"results": facts}
