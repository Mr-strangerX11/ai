"""
Wake word detection using openwakeword.
Runs in a background thread; calls `on_wake` callback when triggered.
"""

import threading
import numpy as np
import pyaudio
from openwakeword.model import Model
from config import get_settings

settings = get_settings()

CHUNK = 1280          # samples per frame (required by openwakeword)
FORMAT = pyaudio.paInt16
CHANNELS = 1
RATE = 16000
THRESHOLD = 0.5       # confidence threshold


class WakeWordDetector:
    def __init__(self, on_wake=None):
        self._on_wake = on_wake
        self._running = False
        self._thread: threading.Thread | None = None
        self._model = Model(wakeword_models=[], inference_framework="onnx")

    def start(self):
        if self._running:
            return
        self._running = True
        self._thread = threading.Thread(target=self._loop, daemon=True)
        self._thread.start()

    def stop(self):
        self._running = False
        if self._thread:
            self._thread.join(timeout=2)

    def _loop(self):
        audio = pyaudio.PyAudio()
        stream = audio.open(
            format=FORMAT,
            channels=CHANNELS,
            rate=RATE,
            input=True,
            frames_per_buffer=CHUNK,
        )
        wake_words = settings.wake_word_list

        try:
            while self._running:
                raw = stream.read(CHUNK, exception_on_overflow=False)
                frame = np.frombuffer(raw, dtype=np.int16)
                prediction = self._model.predict(frame)

                # openwakeword returns scores for each model; we use keyword match
                for word in wake_words:
                    scores = prediction.get(word, {})
                    if isinstance(scores, (int, float)) and scores >= THRESHOLD:
                        if self._on_wake:
                            self._on_wake(word)
                        break
        finally:
            stream.stop_stream()
            stream.close()
            audio.terminate()


# ── Simple keyword fallback (no model required for testing) ──────────

def detect_wake_word_in_text(text: str) -> bool:
    """Check if transcribed text starts with a wake word (text-mode fallback)."""
    lower = text.lower().strip()
    return any(lower.startswith(w) for w in settings.wake_word_list)


def strip_wake_word(text: str) -> str:
    """Remove the wake word prefix from transcribed text."""
    lower = text.lower().strip()
    for w in sorted(settings.wake_word_list, key=len, reverse=True):
        if lower.startswith(w):
            return text[len(w):].strip(" ,.")
    return text
