import { useState, useRef, useEffect } from 'react'
import { Bot, Send, Loader2, CheckCircle, XCircle, Clock } from 'lucide-react'
import { clsx } from 'clsx'
import { runAgentTask, wsUrl } from '../api/client'
import type { AgentStatus, AgentTask } from '../types'

const AGENT_DEFS: { name: string; role: string; emoji: string; description: string }[] = [
  { name: 'CEO Agent', role: 'ceo', emoji: '👔', description: 'Breaks down the task and coordinates all agents' },
  { name: 'Research Agent', role: 'research', emoji: '🔍', description: 'Searches the web, finds leads, analyzes competitors' },
  { name: 'Sales Agent', role: 'sales', emoji: '💼', description: 'Drafts emails, proposals, and follow-ups' },
  { name: 'Developer Agent', role: 'dev', emoji: '💻', description: 'Writes code, fixes bugs, reviews pull requests' },
  { name: 'Finance Agent', role: 'finance', emoji: '💰', description: 'Creates invoices, tracks expenses, generates reports' },
  { name: 'Support Agent', role: 'support', emoji: '🎧', description: 'Handles customer communications and FAQs' },
]

const EXAMPLE_PROMPTS = [
  'Find 5 potential clients for web development in Nepal and draft outreach emails',
  'Create an invoice for Ram Sharma for Rs 45,000 and send it via email',
  'Research our top 3 competitors and suggest how we can differentiate',
  'Review our current expenses and suggest where we can cut costs',
  'Write a React component for a payment confirmation page',
]

const statusIcon = (status: string) => {
  if (status === 'thinking') return <Loader2 size={14} className="animate-spin text-amber-400" />
  if (status === 'done') return <CheckCircle size={14} className="text-green-400" />
  if (status === 'error') return <XCircle size={14} className="text-red-400" />
  return <Clock size={14} className="text-zinc-600" />
}

export default function Agents() {
  const [command, setCommand] = useState('')
  const [task, setTask] = useState<AgentTask | null>(null)
  const [log, setLog] = useState<string[]>([])
  const [agents, setAgents] = useState<AgentStatus[]>(
    AGENT_DEFS.map((a) => ({ name: a.name, role: a.role, emoji: a.emoji, status: 'idle' }))
  )
  const [running, setRunning] = useState(false)
  const logRef = useRef<HTMLDivElement>(null)
  const wsRef = useRef<WebSocket | null>(null)

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: 'smooth' })
  }, [log])

  const runTask = async () => {
    if (!command.trim() || running) return
    setRunning(true)
    setLog([])
    setTask(null)
    setAgents(AGENT_DEFS.map((a) => ({ name: a.name, role: a.role, emoji: a.emoji, status: 'idle' })))

    try {
      const res = await runAgentTask(command)
      const { task_id } = res.data

      const ws = new WebSocket(wsUrl(`/agents/ws/${task_id}`))
      wsRef.current = ws

      ws.onmessage = (e) => {
        const data = JSON.parse(e.data)

        if (data.type === 'log') {
          setLog((prev) => [...prev, data.message])
        }
        if (data.type === 'agent_update') {
          setAgents((prev) =>
            prev.map((a) => (a.role === data.agent_role ? { ...a, status: data.status, output: data.output } : a))
          )
        }
        if (data.type === 'complete') {
          setTask(data.task)
          setRunning(false)
          ws.close()
        }
        if (data.type === 'error') {
          setLog((prev) => [...prev, `❌ Error: ${data.message}`])
          setRunning(false)
          ws.close()
        }
      }
      ws.onerror = () => {
        setLog((prev) => [...prev, '❌ WebSocket error. Check backend is running.'])
        setRunning(false)
      }
    } catch {
      // Backend not available — run a demo simulation
      runDemo(command)
    }
  }

  const runDemo = async (cmd: string) => {
    const steps = [
      { delay: 500, log: `📋 CEO Agent received: "${cmd}"`, agent: 'ceo', status: 'thinking' },
      { delay: 1500, log: '🔍 Research Agent: Searching for relevant data…', agent: 'research', status: 'thinking' },
      { delay: 2500, log: '✅ Research Agent: Found 5 potential leads', agent: 'research', status: 'done' },
      { delay: 3000, log: '💼 Sales Agent: Drafting outreach emails…', agent: 'sales', status: 'thinking' },
      { delay: 4500, log: '💰 Finance Agent: Checking budget considerations…', agent: 'finance', status: 'thinking' },
      { delay: 5000, log: '✅ Finance Agent: Budget analysis complete', agent: 'finance', status: 'done' },
      { delay: 5500, log: '✅ Sales Agent: 5 personalized emails drafted', agent: 'sales', status: 'done' },
      { delay: 6000, log: '👔 CEO Agent: Compiling results…', agent: 'ceo', status: 'done' },
    ]

    for (const step of steps) {
      await new Promise((r) => setTimeout(r, step.delay))
      setLog((prev) => [...prev, step.log])
      setAgents((prev) =>
        prev.map((a) => (a.role === step.agent ? { ...a, status: step.status as AgentStatus['status'] } : a))
      )
    }

    await new Promise((r) => setTimeout(r, 500))
    setTask({
      task_id: 'demo',
      command: cmd,
      status: 'completed',
      agents,
      log,
      result: `## Task Complete\n\nI've completed the task: **${cmd}**\n\n**Research Agent** found 5 qualified leads in the Nepal IT market.\n\n**Sales Agent** drafted 5 personalized outreach emails ready to send.\n\n**Finance Agent** confirmed budget is within range.\n\nAll results are ready. Want me to send the emails now?`,
      created_at: new Date().toISOString(),
    })
    setRunning(false)
  }

  return (
    <div className="p-6 space-y-6 max-w-6xl">
      <div>
        <h1 className="text-2xl font-bold text-white flex items-center gap-2">
          <Bot size={22} className="text-indigo-400" /> AI Agent Team
        </h1>
        <p className="text-sm text-zinc-500 mt-1">Give a complex task — the agents split the work automatically</p>
      </div>

      {/* Command Input */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
        <label className="text-xs text-zinc-500 mb-2 block uppercase tracking-widest">Task for your AI team</label>
        <div className="flex gap-3">
          <textarea
            value={command}
            onChange={(e) => setCommand(e.target.value)}
            placeholder={EXAMPLE_PROMPTS[0]}
            rows={2}
            className="flex-1 bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-3 text-sm text-zinc-200 placeholder-zinc-600 outline-none focus:border-indigo-500 resize-none"
          />
          <button
            onClick={runTask}
            disabled={running || !command.trim()}
            className="px-5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-40 transition-colors flex items-center gap-2 self-stretch text-sm font-medium"
          >
            {running ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
            {running ? 'Working…' : 'Run'}
          </button>
        </div>
        <div className="flex flex-wrap gap-2 mt-3">
          {EXAMPLE_PROMPTS.map((p) => (
            <button key={p} onClick={() => setCommand(p)} className="text-xs text-zinc-500 hover:text-indigo-400 border border-zinc-800 hover:border-indigo-800 px-2.5 py-1 rounded-lg transition-colors">
              {p.slice(0, 48)}…
            </button>
          ))}
        </div>
      </div>

      {/* Agent Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        {AGENT_DEFS.map((def, i) => {
          const agentState = agents.find((a) => a.role === def.role)
          return (
            <div key={def.role} className={clsx(
              'bg-zinc-900 border rounded-xl p-4 transition-all duration-300',
              agentState?.status === 'thinking' && 'border-amber-600/50 bg-amber-900/10',
              agentState?.status === 'done' && 'border-green-600/50 bg-green-900/10',
              agentState?.status === 'idle' && 'border-zinc-800',
            )}>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className="text-xl">{def.emoji}</span>
                  <p className="text-sm font-medium text-zinc-200">{def.name}</p>
                </div>
                {agentState && statusIcon(agentState.status)}
              </div>
              <p className="text-xs text-zinc-500">{def.description}</p>
              {agentState?.output && (
                <p className="text-xs text-green-400 mt-2 border-t border-zinc-800 pt-2">{agentState.output}</p>
              )}
            </div>
          )
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Activity Log */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-zinc-800 flex items-center gap-2">
            <div className={clsx('w-2 h-2 rounded-full', running ? 'bg-green-500 animate-pulse' : 'bg-zinc-700')} />
            <h2 className="text-sm font-semibold text-zinc-300">Activity Log</h2>
          </div>
          <div ref={logRef} className="h-48 overflow-y-auto p-4 space-y-1.5 font-mono">
            {log.length === 0 && !running && (
              <p className="text-xs text-zinc-700">Waiting for task…</p>
            )}
            {log.map((line, i) => (
              <p key={i} className="text-xs text-zinc-400">{line}</p>
            ))}
            {running && <p className="text-xs text-indigo-400 animate-pulse">▊</p>}
          </div>
        </div>

        {/* Result */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-zinc-800">
            <h2 className="text-sm font-semibold text-zinc-300">Result</h2>
          </div>
          <div className="p-4 h-48 overflow-y-auto">
            {!task && <p className="text-xs text-zinc-700">Results will appear here…</p>}
            {task?.result && (
              <div className="prose prose-sm prose-invert max-w-none">
                {task.result.split('\n').map((line, i) => (
                  <p key={i} className={clsx('text-sm', line.startsWith('##') ? 'text-white font-semibold text-base' : line.startsWith('**') ? 'text-indigo-300' : 'text-zinc-300')}>
                    {line.replace(/##\s?/, '').replace(/\*\*/g, '')}
                  </p>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
