"""
Agent API — submit a multi-agent task and stream progress via WebSocket.
"""

import asyncio
import json
import uuid
from datetime import datetime

from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session

from core.agents.orchestrator import MultiAgentOrchestrator
from db.database import get_db
from db.models import AgentTaskRecord

router = APIRouter(prefix="/agents", tags=["agents"])

# In-memory store of active task queues
_task_queues: dict[str, asyncio.Queue] = {}
_task_results: dict[str, str] = {}


class RunRequest(BaseModel):
    command: str


@router.post("/run")
async def run_agent_task(req: RunRequest, db: Session = Depends(get_db)):
    task_id = uuid.uuid4().hex
    queue: asyncio.Queue = asyncio.Queue()
    _task_queues[task_id] = queue

    record = AgentTaskRecord(task_id=task_id, command=req.command)
    db.add(record)
    db.commit()

    # Run orchestrator in background
    asyncio.create_task(_run_task(task_id, req.command, queue, db))

    return {"task_id": task_id, "status": "running"}


async def _run_task(task_id: str, command: str, queue: asyncio.Queue, db: Session):
    orchestrator = MultiAgentOrchestrator()
    try:
        result = await orchestrator.run(command, queue)
        _task_results[task_id] = result

        # Update DB record
        record = db.query(AgentTaskRecord).filter(AgentTaskRecord.task_id == task_id).first()
        if record:
            record.status = "completed"
            record.result = result
            record.completed_at = datetime.utcnow()
            db.commit()

        await queue.put({
            "type": "complete",
            "task": {
                "task_id": task_id,
                "command": command,
                "status": "completed",
                "result": result,
            },
        })
    except Exception as e:
        await queue.put({"type": "error", "message": str(e)})
    finally:
        # Signal done
        await queue.put(None)


@router.websocket("/ws/{task_id}")
async def ws_agent_task(websocket: WebSocket, task_id: str):
    await websocket.accept()

    queue = _task_queues.get(task_id)
    if not queue:
        await websocket.send_json({"type": "error", "message": "Task not found"})
        await websocket.close()
        return

    try:
        while True:
            try:
                event = await asyncio.wait_for(queue.get(), timeout=120)
            except asyncio.TimeoutError:
                await websocket.send_json({"type": "error", "message": "Timeout"})
                break

            if event is None:  # sentinel — task finished
                break

            await websocket.send_json(event)

            if event.get("type") in ("complete", "error"):
                break
    except WebSocketDisconnect:
        pass
    finally:
        _task_queues.pop(task_id, None)


@router.get("/history")
def task_history(db: Session = Depends(get_db)):
    rows = db.query(AgentTaskRecord).order_by(AgentTaskRecord.created_at.desc()).limit(20).all()
    return [
        {
            "task_id": r.task_id,
            "command": r.command,
            "status": r.status,
            "result": r.result,
            "created_at": r.created_at.isoformat(),
        }
        for r in rows
    ]
