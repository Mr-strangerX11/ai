"""
Multi-agent orchestrator.

Flow:
  1. CEO Agent receives task → breaks into sub-tasks via Claude tool use
  2. Sub-tasks dispatched to specialist agents (Research, Sales, Dev, Finance, Support)
  3. Each specialist runs its own Claude call with focused system prompt + tools
  4. CEO aggregates all results into a final response
  5. Progress is streamed via a queue consumed by the WebSocket endpoint
"""

import asyncio
import json
from datetime import datetime
from typing import AsyncGenerator

import anthropic
from config import get_settings

settings = get_settings()

AGENT_DEFS = {
    "research": {
        "name": "Research Agent",
        "emoji": "🔍",
        "system": """You are a Research Agent for a Nepal-based IT company called Chinki IT Solutions.
Your job: research, find leads, analyze competitors, gather market data.
Be specific, cite sources where possible, focus on Nepal/South Asia markets.
Output structured, actionable findings.""",
    },
    "sales": {
        "name": "Sales Agent",
        "emoji": "💼",
        "system": """You are a Sales Agent for Chinki IT Solutions.
Your job: write compelling outreach emails, sales proposals, follow-up messages, and quotations.
Tone: professional yet friendly. Always include a clear CTA.
For Nepal clients: be culturally appropriate, can use Nepali greetings.""",
    },
    "dev": {
        "name": "Developer Agent",
        "emoji": "💻",
        "system": """You are a Developer Agent for Chinki IT Solutions.
Your job: write code, fix bugs, explain technical concepts, generate components, review code.
Stack focus: React, TypeScript, FastAPI, Python, PostgreSQL, Docker.
Output clean, production-ready code with brief explanations.""",
    },
    "finance": {
        "name": "Finance Agent",
        "emoji": "💰",
        "system": """You are a Finance Agent for Chinki IT Solutions.
Your job: analyze expenses, create invoice summaries, budget recommendations, VAT/tax calculations for Nepal.
Nepal VAT rate: 13%. Be precise with numbers.""",
    },
    "support": {
        "name": "Support Agent",
        "emoji": "🎧",
        "system": """You are a Customer Support Agent for Chinki IT Solutions.
Your job: draft customer communications, FAQ responses, handle complaints professionally.
Always be empathetic, solution-focused, and professional.""",
    },
}

CEO_SYSTEM = """You are the CEO Agent coordinating a team of specialist AI agents for Chinki IT Solutions.

Your team:
- Research Agent (🔍): finds leads, analyzes competitors, gathers data
- Sales Agent (💼): writes emails, proposals, follow-ups
- Developer Agent (💻): writes code, fixes bugs
- Finance Agent (💰): handles invoices, expenses, budgets
- Support Agent (🎧): customer communications

Given a task, break it into sub-tasks and assign them to the right agents.
Use the `delegate` tool to assign work. You may delegate to multiple agents.
After all agents complete, synthesize their outputs into a single clear response."""

CEO_TOOLS = [
    {
        "name": "delegate",
        "description": "Assign a sub-task to a specialist agent.",
        "input_schema": {
            "type": "object",
            "properties": {
                "agent": {
                    "type": "string",
                    "enum": ["research", "sales", "dev", "finance", "support"],
                    "description": "Which specialist agent to assign the task to",
                },
                "task": {
                    "type": "string",
                    "description": "Clear description of what this agent should do",
                },
            },
            "required": ["agent", "task"],
        },
    }
]


class MultiAgentOrchestrator:
    def __init__(self):
        self.client = anthropic.Anthropic(api_key=settings.anthropic_api_key)

    async def run(self, command: str, queue: asyncio.Queue) -> str:
        """
        Execute command with multi-agent collaboration.
        Streams events to `queue` as dicts.
        Returns final result string.
        """
        await queue.put({"type": "log", "message": f"📋 CEO Agent received: \"{command}\""})
        await queue.put({"type": "agent_update", "agent_role": "ceo", "status": "thinking"})

        # Step 1: CEO decides which agents to dispatch
        delegations = await self._ceo_plan(command, queue)

        await queue.put({"type": "agent_update", "agent_role": "ceo", "status": "done"})
        await queue.put({"type": "log", "message": f"👔 CEO: {len(delegations)} sub-tasks assigned"})

        # Step 2: Run specialist agents (in parallel where possible)
        agent_results: dict[str, str] = {}
        tasks = [
            self._run_specialist(role, task, queue, agent_results)
            for role, task in delegations
        ]
        await asyncio.gather(*tasks)

        # Step 3: CEO synthesizes
        await queue.put({"type": "log", "message": "👔 CEO Agent: synthesizing results…"})
        final = await self._ceo_synthesize(command, delegations, agent_results)
        await queue.put({"type": "log", "message": "✅ All agents complete!"})

        return final

    async def _ceo_plan(self, command: str, queue: asyncio.Queue) -> list[tuple[str, str]]:
        delegations: list[tuple[str, str]] = []

        response = self.client.messages.create(
            model=settings.claude_model,
            max_tokens=1024,
            system=CEO_SYSTEM,
            tools=CEO_TOOLS,
            messages=[{"role": "user", "content": command}],
        )

        for block in response.content:
            if block.type == "tool_use" and block.name == "delegate":
                role = block.input["agent"]
                task = block.input["task"]
                delegations.append((role, task))
                await queue.put({"type": "log", "message": f"  ↳ {AGENT_DEFS[role]['emoji']} {AGENT_DEFS[role]['name']}: {task[:60]}…"})
                await queue.put({"type": "agent_update", "agent_role": role, "status": "idle"})

        # Fallback: if CEO didn't use tool, dispatch research + sales
        if not delegations:
            delegations = [("research", command), ("sales", f"Based on research, draft response for: {command}")]

        return delegations

    async def _run_specialist(
        self,
        role: str,
        task: str,
        queue: asyncio.Queue,
        results: dict[str, str],
    ) -> None:
        defn = AGENT_DEFS.get(role)
        if not defn:
            return

        await queue.put({"type": "agent_update", "agent_role": role, "status": "thinking"})
        await queue.put({"type": "log", "message": f"{defn['emoji']} {defn['name']}: working on task…"})

        try:
            response = self.client.messages.create(
                model=settings.claude_model,
                max_tokens=1500,
                system=defn["system"],
                messages=[{"role": "user", "content": task}],
            )
            output = "".join(b.text for b in response.content if hasattr(b, "text"))
            results[role] = output

            summary = output[:80].replace("\n", " ") + "…"
            await queue.put({"type": "agent_update", "agent_role": role, "status": "done", "output": summary})
            await queue.put({"type": "log", "message": f"✅ {defn['name']}: complete"})
        except Exception as e:
            results[role] = f"Error: {e}"
            await queue.put({"type": "agent_update", "agent_role": role, "status": "error"})

    async def _ceo_synthesize(
        self,
        original_command: str,
        delegations: list[tuple[str, str]],
        results: dict[str, str],
    ) -> str:
        synthesis_prompt = f"""Original task: {original_command}

Agent results:
{chr(10).join(f"=== {AGENT_DEFS.get(role, {}).get('name', role)} ==={chr(10)}{results.get(role, 'No output')}" for role, _ in delegations)}

Synthesize these results into a single, clear, actionable response for the user.
Be concise. Highlight the most important findings and next steps."""

        response = self.client.messages.create(
            model=settings.claude_model,
            max_tokens=2000,
            system=CEO_SYSTEM,
            messages=[{"role": "user", "content": synthesis_prompt}],
        )
        return "".join(b.text for b in response.content if hasattr(b, "text"))
