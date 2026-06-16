"""Speech-to-Text using faster-whisper (runs locally, no API cost)."""

from pathlib import Path
from faster_whisper import WhisperModel
from config import get_settings

settings = get_settings()

_model: WhisperModel | None = None


def _get_model() -> WhisperModel:
    global _model
    if _model is None:
        # device="cpu" works everywhere; use "cuda" if GPU is available
        _model = WhisperModel(settings.whisper_model, device="cpu", compute_type="int8")
    return _model


def transcribe(audio_path: str | Path) -> str:
    """Transcribe an audio file and return the full text."""
    model = _get_model()
    segments, _ = model.transcribe(str(audio_path), beam_size=5)
    return " ".join(s.text.strip() for s in segments).strip()


def transcribe_with_language(audio_path: str | Path) -> tuple[str, str]:
    """Returns (transcribed_text, detected_language_code)."""
    model = _get_model()
    segments, info = model.transcribe(str(audio_path), beam_size=5)
    text = " ".join(s.text.strip() for s in segments).strip()
    return text, info.language
