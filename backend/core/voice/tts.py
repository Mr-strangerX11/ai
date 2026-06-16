"""Text-to-Speech using edge-tts (Microsoft neural voices, free, online)."""

import asyncio
import uuid
from pathlib import Path

import edge_tts
from config import get_settings

settings = get_settings()

# Voice map: language code → Edge TTS voice
VOICE_MAP = {
    "ne": "ne-NP-HemkalaNeural",   # Nepali female
    "hi": "hi-IN-SwaraNeural",     # Hindi female
    "en": "en-US-JennyNeural",     # English female
}


async def synthesize(text: str, lang: str = "ne", output_path: Path | None = None) -> Path:
    """Convert text to speech and save as MP3. Returns the output path."""
    voice = VOICE_MAP.get(lang, settings.tts_voice)
    if output_path is None:
        output_path = settings.audio_dir / f"{uuid.uuid4().hex}.mp3"

    communicate = edge_tts.Communicate(text, voice)
    await communicate.save(str(output_path))
    return output_path


def synthesize_sync(text: str, lang: str = "ne", output_path: Path | None = None) -> Path:
    return asyncio.run(synthesize(text, lang, output_path))
