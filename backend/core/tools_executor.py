"""
Bridges Claude tool calls → actual system actions.
Injected into AIBrain as `tool_executor`.
"""

import json
import subprocess
import uuid
from datetime import datetime
from pathlib import Path

import mss
from sqlalchemy.orm import Session

from config import get_settings
from core.memory import get_memory_store
from db.models import Task, Invoice

settings = get_settings()

APP_PATHS = {
    "chrome": r"C:\Program Files\Google\Chrome\Application\chrome.exe",
    "vscode": "code",
    "notepad": "notepad.exe",
    "explorer": "explorer.exe",
    "calculator": "calc.exe",
    "terminal": "cmd.exe",
}


class ToolExecutor:
    def __init__(self, db: Session, user_id: int | None = None):
        self.db = db
        self.user_id = user_id
        self.memory = get_memory_store()

    async def __call__(self, tool_name: str, inputs: dict) -> str:
        handler = getattr(self, f"_tool_{tool_name}", self._unknown)
        return await handler(inputs)

    # ── Tool handlers ────────────────────────────────────────────────

    async def _tool_remember(self, inputs: dict) -> str:
        self.memory.save_to_db(
            self.db,
            category=inputs["category"],
            key=inputs["key"],
            value=inputs["value"],
            user_id=self.user_id,
        )
        return json.dumps({"status": "remembered", "key": inputs["key"]})

    async def _tool_recall(self, inputs: dict) -> str:
        facts = self.memory.search_facts(inputs["query"], n=5)
        convos = self.memory.search_conversations(inputs["query"], n=3)
        return json.dumps({"facts": facts, "related_conversations": convos})

    async def _tool_create_task(self, inputs: dict) -> str:
        task = Task(
            title=inputs["title"],
            description=inputs.get("description"),
            due_at=datetime.fromisoformat(inputs["due_date"]) if inputs.get("due_date") else None,
        )
        self.db.add(task)
        self.db.commit()
        return json.dumps({"status": "created", "task_id": task.id, "title": task.title})

    async def _tool_create_invoice(self, inputs: dict) -> str:
        amount = float(inputs["amount"])
        tax_pct = float(inputs.get("tax_percent", 13))
        tax = round(amount * tax_pct / 100, 2)
        total = round(amount + tax, 2)
        inv_number = f"INV-{datetime.now().strftime('%Y%m%d')}-{uuid.uuid4().hex[:4].upper()}"

        invoice = Invoice(
            invoice_number=inv_number,
            client_name=inputs["client_name"],
            client_email=inputs.get("client_email"),
            amount=amount,
            tax=tax,
            total=total,
            description=inputs.get("description"),
        )
        self.db.add(invoice)
        self.db.commit()

        # PDF generation deferred — returns invoice data for now
        return json.dumps({
            "status": "created",
            "invoice_number": inv_number,
            "client": inputs["client_name"],
            "amount": amount,
            "tax": tax,
            "total": total,
        })

    async def _tool_open_application(self, inputs: dict) -> str:
        app = inputs["app"]
        path = APP_PATHS.get(app)
        if not path:
            return json.dumps({"error": f"Unknown app: {app}"})
        try:
            subprocess.Popen([path], shell=(app == "vscode"))
            return json.dumps({"status": "opened", "app": app})
        except FileNotFoundError:
            return json.dumps({"error": f"{app} not found at {path}"})

    async def _tool_take_screenshot(self, _inputs: dict) -> str:
        out = settings.audio_dir / f"screenshot_{uuid.uuid4().hex[:8]}.png"
        with mss.mss() as sct:
            sct.shot(output=str(out))
        return json.dumps({"status": "captured", "path": str(out)})

    async def _tool_get_datetime(self, _inputs: dict) -> str:
        return datetime.now().isoformat()

    async def _unknown(self, inputs: dict) -> str:
        return json.dumps({"error": "unknown tool"})
