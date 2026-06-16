"""Chinki AI Assistant — FastAPI entry point."""

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from config import get_settings
from db.database import init_db
from api.chat import router as chat_router
from api.voice import router as voice_router
from api.memory import router as memory_router
from api.crm import router as crm_router
from api.accounting import router as accounting_router
from api.invoices import router as invoices_router
from api.tasks import router as tasks_router
from api.agents import router as agents_router
from api.dashboard import router as dashboard_router
from api.email import router as email_router
from api.whatsapp import router as whatsapp_router

settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    settings.data_dir.mkdir(parents=True, exist_ok=True)
    settings.audio_dir.mkdir(parents=True, exist_ok=True)
    settings.memory_dir.mkdir(parents=True, exist_ok=True)
    init_db()
    yield


app = FastAPI(
    title="Chinki AI Assistant",
    version="1.0.0",
    description="Jarvis-style AI employee with voice, memory, CRM, accounting, and multi-agent automation.",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(chat_router)
app.include_router(voice_router)
app.include_router(memory_router)
app.include_router(crm_router)
app.include_router(accounting_router)
app.include_router(invoices_router)
app.include_router(tasks_router)
app.include_router(agents_router)
app.include_router(dashboard_router)
app.include_router(email_router)
app.include_router(whatsapp_router)


@app.get("/", tags=["health"])
def root():
    return {"status": "online", "assistant": "Chinki AI", "version": "1.0.0"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host=settings.host, port=settings.port, reload=True)
