# Chinki Backend — Setup Guide

## 1. Prerequisites

- Python 3.11+
- pip

## 2. Create virtual environment

```
cd backend
python -m venv venv
venv\Scripts\activate        # Windows
```

## 3. Install dependencies

```
pip install -r requirements.txt
```

After install, also run:

```
playwright install chromium
```

## 4. Configure environment

```
copy .env.example .env
```

Open `.env` and fill in:

```
ANTHROPIC_API_KEY=sk-ant-xxxxxxxxxx   # get from console.anthropic.com
```

Other keys are optional for the core voice+chat features.

## 5. Run the server

```
python main.py
```

Server starts at: http://localhost:8000

Interactive API docs: http://localhost:8000/docs

## 6. Test voice chat (text mode)

```
curl -X POST http://localhost:8000/chat/ \
  -H "Content-Type: application/json" \
  -d '{"message": "hello chinki", "user_name": "Suruchi"}'
```

## 7. Test voice upload

```
curl -X POST http://localhost:8000/voice/speak \
  -F "audio=@your_voice.wav" \
  -F "user_name=Suruchi" \
  --output reply.mp3
```

## 8. WebSocket chat (browser / frontend)

```js
const ws = new WebSocket("ws://localhost:8000/chat/ws/my-session-id");
ws.send(JSON.stringify({ message: "नमस्ते", user_name: "Suruchi" }));
ws.onmessage = e => console.log(JSON.parse(e.data).reply);
```

## Architecture

```
backend/
├── main.py               ← FastAPI app + lifespan
├── config.py             ← Settings (reads .env)
├── requirements.txt
├── api/
│   ├── chat.py           ← POST /chat/ + WS /chat/ws/{id}
│   ├── voice.py          ← POST /voice/speak, /voice/tts, /voice/stt
│   └── memory.py         ← GET/POST/DELETE /memory/
├── core/
│   ├── ai_brain.py       ← Claude AI + tool use loop
│   ├── memory.py         ← ChromaDB + SQLite memory
│   ├── tools_executor.py ← Maps tool names → real actions
│   └── voice/
│       ├── stt.py        ← faster-whisper transcription
│       ├── tts.py        ← edge-tts synthesis
│       └── wake_word.py  ← openwakeword listener
├── db/
│   ├── database.py       ← SQLAlchemy engine + session
│   └── models.py         ← User, Conversation, Memory, Task, Invoice
└── data/                 ← auto-created at runtime
    ├── chinki.db
    ├── audio/
    └── memory/           ← ChromaDB vector store
```

## Next steps (to add later)

- [ ] Invoice PDF generation (reportlab)
- [ ] WhatsApp Business API integration
- [ ] Email sending (aiosmtplib)
- [ ] React frontend dashboard
- [ ] Nepal payment QR (eSewa / Khalti / Fonepay)
- [ ] Screen vision (send screenshot to Claude vision)
- [ ] Camera vision (OpenCV → Claude)
