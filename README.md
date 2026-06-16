# Chinki AI — Your AI Employee

A Jarvis-style AI assistant and business operating system built with Claude, FastAPI, and React.

## Features

- **Voice Assistant** — Wake word detection, Whisper STT, Edge TTS (Nepali/Hindi/English)
- **AI Chat** — Streaming Claude responses with tool use
- **Multi-Agent System** — CEO + Research/Sales/Dev/Finance/Support agents working in parallel
- **CRM** — Customer management with Kanban pipeline
- **Accounting** — Income/expense tracker with P&L reports
- **Invoices** — PDF generation + email delivery
- **WhatsApp** — Business messaging via Meta Cloud API
- **Long-Term Memory** — ChromaDB vector store + SQLite
- **PC Control** — Open apps, take screenshots

## Stack

| Layer | Technology |
|-------|-----------|
| AI Brain | Claude (Anthropic) |
| Backend | FastAPI + SQLAlchemy + SQLite |
| Voice STT | faster-whisper (Whisper) |
| Voice TTS | Edge TTS (Microsoft Neural) |
| Memory | ChromaDB + SQLite |
| Frontend | React + TypeScript + TailwindCSS |
| Charts | Recharts |

## Quick Start

### Backend

```bash
cd backend
python -m venv venv
venv\Scripts\activate        # Windows
pip install -r requirements.txt
playwright install chromium

copy .env.example .env       # then add your ANTHROPIC_API_KEY
python main.py
```

API: http://localhost:8000  
Docs: http://localhost:8000/docs

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Dashboard: http://localhost:3000

## Environment Variables

Copy `backend/.env.example` to `backend/.env` and fill in:

```env
ANTHROPIC_API_KEY=sk-ant-...        # Required — get from console.anthropic.com
WHATSAPP_TOKEN=...                   # Optional — Meta Business API
WHATSAPP_PHONE_ID=...               # Optional
SMTP_USER=your@gmail.com            # Optional — for email sending
SMTP_PASSWORD=app-password           # Optional
```

## Project Structure

```
chinki/
├── backend/
│   ├── main.py               ← FastAPI app
│   ├── config.py             ← Settings from .env
│   ├── api/                  ← REST + WebSocket endpoints
│   │   ├── chat.py           ← Streaming chat
│   │   ├── voice.py          ← STT / TTS / voice turn
│   │   ├── crm.py            ← Customer management
│   │   ├── accounting.py     ← Transactions & P&L
│   │   ├── invoices.py       ← Invoice PDF + email
│   │   ├── tasks.py          ← Task management
│   │   ├── agents.py         ← Multi-agent WebSocket
│   │   ├── whatsapp.py       ← WhatsApp Business API
│   │   └── email.py          ← SMTP email sending
│   ├── core/
│   │   ├── ai_brain.py       ← Claude + tool use loop
│   │   ├── memory.py         ← ChromaDB + SQLite memory
│   │   ├── pdf_generator.py  ← ReportLab invoice PDFs
│   │   ├── email_sender.py   ← aiosmtplib email
│   │   ├── whatsapp.py       ← Meta Cloud API
│   │   ├── tools_executor.py ← Tool → action bridge
│   │   └── voice/
│   │       ├── stt.py        ← Whisper transcription
│   │       ├── tts.py        ← Edge TTS synthesis
│   │       └── wake_word.py  ← openwakeword listener
│   └── db/
│       ├── database.py       ← SQLAlchemy engine
│       └── models.py         ← All DB models
└── frontend/
    └── src/
        ├── pages/            ← Dashboard, Chat, Voice, CRM, Accounting…
        ├── components/       ← Layout, Sidebar, StatCard
        ├── api/              ← Axios client
        └── store/            ← Zustand state
```

## Voice Commands (examples)

```
"Chinki, create invoice for Ram, Rs 45,000"
"Show pending tasks"
"Send WhatsApp to Sita about project update"
"What is my revenue this month?"
"Open VS Code"
"Find 5 potential clients for web development"
```

---

Built with Claude by Anthropic · Chinki IT Solutions · Kathmandu, Nepal
