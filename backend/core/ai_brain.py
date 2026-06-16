"""
Claude-powered AI brain.
Maintains per-session conversation history and exposes tool use for
memory, tasks, files, PC control, and more.
"""

import json
from datetime import datetime
from typing import Any

import anthropic
from config import get_settings

settings = get_settings()

# Tool definitions Claude can call
TOOLS: list[dict] = [
    {
        "name": "remember",
        "description": "Store a piece of information about the user or their business in long-term memory.",
        "input_schema": {
            "type": "object",
            "properties": {
                "category": {"type": "string", "enum": ["preference", "fact", "task", "customer"]},
                "key": {"type": "string", "description": "Short label for this memory, e.g. 'user_name'"},
                "value": {"type": "string", "description": "What to remember"},
            },
            "required": ["category", "key", "value"],
        },
    },
    {
        "name": "recall",
        "description": "Search long-term memory for stored facts about the user or their business.",
        "input_schema": {
            "type": "object",
            "properties": {
                "query": {"type": "string", "description": "What to look for in memory"},
            },
            "required": ["query"],
        },
    },
    {
        "name": "create_task",
        "description": "Create a new task or reminder for the user.",
        "input_schema": {
            "type": "object",
            "properties": {
                "title": {"type": "string"},
                "description": {"type": "string"},
                "due_date": {"type": "string", "description": "ISO 8601 date string, optional"},
            },
            "required": ["title"],
        },
    },
    {
        "name": "create_invoice",
        "description": "Generate a PDF invoice and save it to the database.",
        "input_schema": {
            "type": "object",
            "properties": {
                "client_name": {"type": "string"},
                "client_email": {"type": "string"},
                "amount": {"type": "number"},
                "description": {"type": "string"},
                "tax_percent": {"type": "number", "description": "Tax rate in percent, e.g. 13 for 13%"},
            },
            "required": ["client_name", "amount", "description"],
        },
    },
    {
        "name": "open_application",
        "description": "Open an application on the user's computer.",
        "input_schema": {
            "type": "object",
            "properties": {
                "app": {
                    "type": "string",
                    "enum": ["chrome", "vscode", "notepad", "explorer", "calculator", "terminal"],
                },
            },
            "required": ["app"],
        },
    },
    {
        "name": "take_screenshot",
        "description": "Take a screenshot of the current screen and analyse it.",
        "input_schema": {"type": "object", "properties": {}, "required": []},
    },
    {
        "name": "get_datetime",
        "description": "Get the current date and time.",
        "input_schema": {"type": "object", "properties": {}, "required": []},
    },
]

SYSTEM_PROMPT = """You are Chinki, a highly capable AI assistant for {user_name}.
You speak English, Nepali, and Hindi fluently.
You help with:
- Business tasks (invoices, emails, WhatsApp, customer management)
- PC control (open apps, take screenshots, browser automation)
- Information retrieval, research, and analysis
- Long-term memory (you remember names, preferences, customers, projects)
- Task and calendar management

Current date/time: {datetime}

Personality:
- Warm, professional, and efficient
- Proactive: suggest relevant follow-ups
- When the user speaks Nepali, reply in Nepali
- Keep responses concise for voice; detailed when text is preferred

You have tools available. Use them whenever they fit the user's request.
"""


class AIBrain:
    def __init__(self, tool_executor=None):
        self.client = anthropic.Anthropic(api_key=settings.anthropic_api_key)
        self.tool_executor = tool_executor  # injected: async callable(tool_name, tool_input) -> str
        self._sessions: dict[str, list[dict]] = {}

    def _system(self, user_name: str = "User") -> str:
        return SYSTEM_PROMPT.format(
            user_name=user_name,
            datetime=datetime.now().strftime("%Y-%m-%d %H:%M"),
        )

    def _history(self, session_id: str) -> list[dict]:
        return self._sessions.setdefault(session_id, [])

    def clear_session(self, session_id: str) -> None:
        self._sessions.pop(session_id, None)

    async def chat(
        self,
        session_id: str,
        user_message: str,
        user_name: str = "User",
    ) -> str:
        history = self._history(session_id)
        history.append({"role": "user", "content": user_message})

        reply = await self._call_claude(history, user_name)
        history.append({"role": "assistant", "content": reply})

        # Keep history bounded to last 40 turns to avoid token bloat
        if len(history) > 40:
            self._sessions[session_id] = history[-40:]

        return reply

    async def _call_claude(self, history: list[dict], user_name: str) -> str:
        response = self.client.messages.create(
            model=settings.claude_model,
            max_tokens=2048,
            system=self._system(user_name),
            tools=TOOLS,
            messages=history,
        )

        # Handle tool use loop
        while response.stop_reason == "tool_use":
            tool_results = []
            assistant_content = response.content

            for block in response.content:
                if block.type == "tool_use":
                    result = await self._execute_tool(block.name, block.input)
                    tool_results.append(
                        {
                            "type": "tool_result",
                            "tool_use_id": block.id,
                            "content": result,
                        }
                    )

            # Feed tool results back
            history.append({"role": "assistant", "content": assistant_content})
            history.append({"role": "user", "content": tool_results})

            response = self.client.messages.create(
                model=settings.claude_model,
                max_tokens=2048,
                system=self._system(user_name),
                tools=TOOLS,
                messages=history,
            )

        # Extract final text
        for block in response.content:
            if hasattr(block, "text"):
                return block.text

        return ""

    async def _execute_tool(self, name: str, inputs: dict[str, Any]) -> str:
        if self.tool_executor:
            return await self.tool_executor(name, inputs)

        # Fallback stubs used when no executor is injected (e.g. unit tests)
        if name == "get_datetime":
            return datetime.now().isoformat()
        return json.dumps({"status": "ok", "tool": name, "inputs": inputs})
