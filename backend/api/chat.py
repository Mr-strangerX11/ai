"""
Chat API — text chat via REST and streaming via WebSocket.
The WebSocket endpoint streams tokens word-by-word using anthropic.messages.stream().
"""

import uuid
from datetime import datetime

import anthropic
from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session

from config import get_settings
from core.ai_brain import AIBrain, TOOLS, SYSTEM_PROMPT
from core.tools_executor import ToolExecutor
from db.database import get_db

settings = get_settings()
router = APIRouter(prefix="/chat", tags=["chat"])

_brain: AIBrain | None = None


def get_brain(db: Session = Depends(get_db)) -> AIBrain:
    global _brain
    if _brain is None:
        _brain = AIBrain()
    _brain.tool_executor = ToolExecutor(db=db)
    return _brain


class ChatRequest(BaseModel):
    message: str
    session_id: str | None = None
    user_name: str = "User"


class ChatResponse(BaseModel):
    reply: str
    session_id: str


@router.post("/", response_model=ChatResponse)
async def chat(req: ChatRequest, brain: AIBrain = Depends(get_brain)):
    session_id = req.session_id or uuid.uuid4().hex
    reply = await brain.chat(session_id, req.message, req.user_name)
    return ChatResponse(reply=reply, session_id=session_id)


@router.delete("/session/{session_id}")
async def clear_session(session_id: str, brain: AIBrain = Depends(get_brain)):
    brain.clear_session(session_id)
    return {"status": "cleared"}


# ── Streaming WebSocket ──────────────────────────────────────────────

@router.websocket("/ws/{session_id}")
async def ws_chat(websocket: WebSocket, session_id: str, db: Session = Depends(get_db)):
    """
    Streams Claude's response token-by-token.
    Protocol (JSON frames):
      client → { "message": "...", "user_name": "..." }
      server → { "type": "token", "token": "..." }   (repeated)
      server → { "type": "done",  "reply": "..." }
      server → { "type": "tool",  "name": "...", "status": "running"|"done" }
      server → { "type": "error", "message": "..." }
    """
    await websocket.accept()
    client = anthropic.Anthropic(api_key=settings.anthropic_api_key)
    executor = ToolExecutor(db=db)
    history: list[dict] = []

    try:
        while True:
            data = await websocket.receive_json()
            message = data.get("message", "").strip()
            user_name = data.get("user_name", "User")
            if not message:
                continue

            history.append({"role": "user", "content": message})
            system = SYSTEM_PROMPT.format(
                user_name=user_name,
                datetime=datetime.now().strftime("%Y-%m-%d %H:%M"),
            )

            full_reply = await _stream_response(
                client=client,
                websocket=websocket,
                system=system,
                history=history,
                executor=executor,
            )

            history.append({"role": "assistant", "content": full_reply})
            if len(history) > 40:
                history = history[-40:]

            await websocket.send_json({"type": "done", "reply": full_reply, "session_id": session_id})

    except WebSocketDisconnect:
        pass
    except Exception as e:
        try:
            await websocket.send_json({"type": "error", "message": str(e)})
        except Exception:
            pass


async def _stream_response(
    client: anthropic.Anthropic,
    websocket: WebSocket,
    system: str,
    history: list[dict],
    executor: ToolExecutor,
) -> str:
    """Stream tokens, handle tool use, return full assembled reply."""
    accumulated = ""

    with client.messages.stream(
        model=settings.claude_model,
        max_tokens=2048,
        system=system,
        tools=TOOLS,
        messages=history,
    ) as stream:
        for text in stream.text_stream:
            accumulated += text
            await websocket.send_json({"type": "token", "token": text})

    final = stream.get_final_message()

    # Handle tool use — pause streaming, run tool, then continue
    if final.stop_reason == "tool_use":
        tool_results = []
        for block in final.content:
            if block.type == "tool_use":
                await websocket.send_json({"type": "tool", "name": block.name, "status": "running"})
                result = await executor(block.name, block.input)
                await websocket.send_json({"type": "tool", "name": block.name, "status": "done"})
                tool_results.append({
                    "type": "tool_result",
                    "tool_use_id": block.id,
                    "content": result,
                })

        # Resume streaming after tool results
        new_history = history + [
            {"role": "assistant", "content": final.content},
            {"role": "user", "content": tool_results},
        ]
        with client.messages.stream(
            model=settings.claude_model,
            max_tokens=2048,
            system=system,
            tools=TOOLS,
            messages=new_history,
        ) as stream2:
            accumulated = ""
            for text in stream2.text_stream:
                accumulated += text
                await websocket.send_json({"type": "token", "token": text})

    return accumulated
