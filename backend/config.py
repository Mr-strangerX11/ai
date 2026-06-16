from pydantic_settings import BaseSettings
from functools import lru_cache
from pathlib import Path


class Settings(BaseSettings):
    # AI
    anthropic_api_key: str = ""
    claude_model: str = "claude-sonnet-4-6"

    # Voice
    whisper_model: str = "base"
    tts_voice: str = "ne-NP-HemkalaNeural"
    wake_words: str = "hey chinki,chinki,hey assistant"

    # DB
    database_url: str = "sqlite:///./data/chinki.db"

    # Server
    host: str = "0.0.0.0"
    port: int = 8000
    secret_key: str = "change-me"

    # Business
    whatsapp_token: str = ""
    whatsapp_phone_id: str = ""
    smtp_host: str = "smtp.gmail.com"
    smtp_port: int = 587
    smtp_user: str = ""
    smtp_password: str = ""

    class Config:
        env_file = ".env"

    @property
    def wake_word_list(self) -> list[str]:
        return [w.strip() for w in self.wake_words.split(",")]

    @property
    def data_dir(self) -> Path:
        return Path(__file__).parent / "data"

    @property
    def audio_dir(self) -> Path:
        return self.data_dir / "audio"

    @property
    def memory_dir(self) -> Path:
        return self.data_dir / "memory"


@lru_cache
def get_settings() -> Settings:
    return Settings()
