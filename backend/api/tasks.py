from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from db.database import get_db
from db.models import Task

router = APIRouter(prefix="/tasks", tags=["tasks"])


class TaskIn(BaseModel):
    title: str
    description: str | None = None
    due_at: str | None = None   # ISO date string


class TaskPatch(BaseModel):
    title: str | None = None
    description: str | None = None
    status: str | None = None
    due_at: str | None = None


def _serialize(t: Task) -> dict:
    return {
        "id": t.id,
        "title": t.title,
        "description": t.description,
        "status": t.status,
        "due_at": t.due_at.isoformat() if t.due_at else None,
        "created_at": t.created_at.isoformat(),
    }


@router.get("/")
def list_tasks(db: Session = Depends(get_db)):
    return [_serialize(t) for t in db.query(Task).order_by(Task.created_at.desc()).all()]


@router.post("/", status_code=201)
def create_task(data: TaskIn, db: Session = Depends(get_db)):
    t = Task(
        title=data.title,
        description=data.description,
        due_at=datetime.fromisoformat(data.due_at) if data.due_at else None,
    )
    db.add(t)
    db.commit()
    db.refresh(t)
    return _serialize(t)


@router.patch("/{task_id}")
def update_task(task_id: int, data: TaskPatch, db: Session = Depends(get_db)):
    t = db.query(Task).filter(Task.id == task_id).first()
    if not t:
        raise HTTPException(404, "Task not found")
    for k, v in data.model_dump(exclude_none=True).items():
        if k == "due_at" and v:
            setattr(t, k, datetime.fromisoformat(v))
        else:
            setattr(t, k, v)
    db.commit()
    return _serialize(t)


@router.delete("/{task_id}")
def delete_task(task_id: int, db: Session = Depends(get_db)):
    t = db.query(Task).filter(Task.id == task_id).first()
    if t:
        db.delete(t)
        db.commit()
    return {"status": "deleted"}
