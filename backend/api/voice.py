"""
Voice API — upload audio → STT → AI → TTS → return MP3.
Also exposes a text-to-speech endpoint.
"""

import uuid
from pathlib import Path

from fastapi import APIRouter, UploadFile, File, Form, Depends
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from core.ai_brain import AIBrain
from core.tools_executor import ToolExecutor
from core.voice.stt import transcribe_with_language
from core.voice.tts import synthesize
from core.voice.wake_word import strip_wake_word
from db.database import get_db
from config import get_settings

settings = get_settings()
router = APIRouter(prefix="/voice", tags=["voice"])


@router.post("/speak")
async def voice_turn(
    audio: UploadFile = File(...),
    session_id: str = Form(default=""),
    user_name: str = Form(default="User"),
    db: Session = Depends(get_db),
):
    """
    Full voice round-trip:
      1. Save uploaded audio
      2. Transcribe with Whisper
      3. Send to Claude
      4. Synthesise reply to MP3
      5. Return MP3
    """
    if not session_id:
        session_id = uuid.uuid4().hex

    # Save uploaded audio
    audio_in = settings.audio_dir / f"input_{uuid.uuid4().hex}.wav"
    audio_in.write_bytes(await audio.read())

    # STT
    text, lang = transcribe_with_language(audio_in)
    command = strip_wake_word(text)

    # AI
    brain = AIBrain(tool_executor=ToolExecutor(db=db))
    reply = await brain.chat(session_id, command, user_name)

    # TTS
    audio_out = await synthesize(reply, lang=lang)

    # Cleanup input file
    audio_in.unlink(missing_ok=True)

    return FileResponse(
        path=str(audio_out),
        media_type="audio/mpeg",
        filename=audio_out.name,
        headers={
            "X-Transcript": text,
            "X-Reply": reply,
            "X-Session-Id": session_id,
        },
    )


@router.post("/tts")
async def text_to_speech(text: str = Form(...), lang: str = Form(default="ne")):
    """Convert text to MP3 speech."""
    audio_out = await synthesize(text, lang=lang)
    return FileResponse(
        path=str(audio_out),
        media_type="audio/mpeg",
        filename=audio_out.name,
    )


@router.post("/stt")
async def speech_to_text(audio: UploadFile = File(...)):
    """Transcribe audio file to text."""
    audio_path = settings.audio_dir / f"stt_{uuid.uuid4().hex}.wav"
    audio_path.write_bytes(await audio.read())
    text, lang = transcribe_with_language(audio_path)
    audio_path.unlink(missing_ok=True)
    return {"text": text, "language": lang}
