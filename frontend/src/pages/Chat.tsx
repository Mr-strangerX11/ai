import { useState, useEffect, useRef, useCallback } from 'react'
import { Send, Trash2, Zap } from 'lucide-react'
import { clsx } from 'clsx'
import { useStore } from '../store'
import { wsUrl } from '../api/client'
import { format } from 'date-fns'

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: string
  isStreaming?: boolean
}

type WsStatus = 'connecting' | 'connected' | 'disconnected'

function newId() {
  return Math.random().toString(36).slice(2)
}

export default function Chat() {
  const [input, setInput] = useState('')
  const [messages, setMessages] = useState<Message[]>([])
  const [wsStatus, setWsStatus] = useState<WsStatus>('connecting')
  const [activeTools, setActiveTools] = useState<string[]>([])
  const wsRef = useRef<WebSocket | null>(null)
  const bottomRef = useRef<HTMLDivElement>(null)
  const streamingIdRef = useRef<string | null>(null)

  const { sessionId, userName, resetSession } = useStore()

  const connect = useCallback(() => {
    const ws = new WebSocket(wsUrl(`/chat/ws/${sessionId}`))
    ws.onopen = () => setWsStatus('connected')
    ws.onclose = () => {
      setWsStatus('disconnected')
      // Reconnect after 2s
      setTimeout(connect, 2000)
    }
    ws.onmessage = (e) => {
      const data = JSON.parse(e.data)

      if (data.type === 'token') {
        setMessages((prev) => {
          const id = streamingIdRef.current
          if (!id) return prev
          return prev.map((m) =>
            m.id === id ? { ...m, content: m.content + data.token } : m
          )
        })
      }

      if (data.type === 'tool') {
        if (data.status === 'running') setActiveTools((t) => [...t, data.name])
        if (data.status === 'done') setActiveTools((t) => t.filter((n) => n !== data.name))
      }

      if (data.type === 'done') {
        streamingIdRef.current = null
        setActiveTools([])
        setMessages((prev) =>
          prev.map((m) => m.id === streamingIdRef.current ? { ...m, isStreaming: false } : m)
        )
        // Ensure streaming flag is cleared
        setMessages((prev) => prev.map((m) => ({ ...m, isStreaming: false })))
      }

      if (data.type === 'error') {
        streamingIdRef.current = null
        setMessages((prev) => [
          ...prev,
          { id: newId(), role: 'assistant', content: `⚠️ ${data.message}`, timestamp: new Date().toISOString() },
        ])
      }
    }
    wsRef.current = ws
  }, [sessionId])

  useEffect(() => {
    connect()
    return () => wsRef.current?.close()
  }, [connect])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const send = () => {
    const text = input.trim()
    if (!text || !wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return

    // Add user message
    setMessages((prev) => [
      ...prev,
      { id: newId(), role: 'user', content: text, timestamp: new Date().toISOString() },
    ])

    // Prepare streaming assistant message
    const assistantId = newId()
    streamingIdRef.current = assistantId
    setMessages((prev) => [
      ...prev,
      { id: assistantId, role: 'assistant', content: '', timestamp: new Date().toISOString(), isStreaming: true },
    ])

    wsRef.current.send(JSON.stringify({ message: text, user_name: userName }))
    setInput('')
  }

  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      send()
    }
  }

  const clear = () => {
    setMessages([])
    streamingIdRef.current = null
    resetSession()
  }

  const statusColors: Record<WsStatus, string> = {
    connecting: 'bg-amber-500',
    connected: 'bg-green-500',
    disconnected: 'bg-red-500',
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-3.5 border-b border-zinc-800 bg-zinc-900/50 shrink-0">
        <div className="flex items-center gap-3">
          <div className={clsx('w-2 h-2 rounded-full', statusColors[wsStatus], wsStatus === 'connecting' && 'animate-pulse')} />
          <p className="text-sm font-medium text-zinc-200">
            {wsStatus === 'connected' ? 'Chinki is ready' : wsStatus === 'connecting' ? 'Connecting…' : 'Reconnecting…'}
          </p>
          {activeTools.length > 0 && (
            <div className="flex items-center gap-1.5 bg-indigo-900/40 border border-indigo-800/50 px-2.5 py-0.5 rounded-full">
              <Zap size={11} className="text-indigo-400 animate-pulse" />
              <span className="text-xs text-indigo-300">{activeTools.join(', ')}</span>
            </div>
          )}
        </div>
        <button onClick={clear} className="flex items-center gap-1.5 text-xs text-zinc-500 hover:text-red-400 transition-colors">
          <Trash2 size={13} /> Clear
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <div className="w-16 h-16 rounded-2xl bg-indigo-600/20 flex items-center justify-center mb-4">
              <span className="text-3xl">🤖</span>
            </div>
            <p className="text-zinc-300 font-medium">नमस्ते! म Chinki हुँ।</p>
            <p className="text-zinc-500 text-sm mt-1">Your AI employee. Ask me anything.</p>
            <div className="mt-6 grid grid-cols-2 gap-2 max-w-sm w-full">
              {[
                'Create invoice for Ram, Rs 45,000',
                'Show pending tasks',
                'Draft email to Sita about project',
                'What is my revenue this month?',
              ].map((s) => (
                <button
                  key={s}
                  onClick={() => { setInput(s) }}
                  className="text-xs text-left px-3 py-2 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-zinc-200 hover:border-zinc-700 transition-colors"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg) => (
          <div key={msg.id} className={clsx('flex', msg.role === 'user' ? 'justify-end' : 'justify-start')}>
            {msg.role === 'assistant' && (
              <div className="w-7 h-7 rounded-full bg-indigo-600/30 flex items-center justify-center mr-2 mt-1 shrink-0 text-xs">🤖</div>
            )}
            <div
              className={clsx(
                'max-w-[75%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed',
                msg.role === 'user'
                  ? 'bg-indigo-600 text-white rounded-tr-sm'
                  : 'bg-zinc-800 text-zinc-200 rounded-tl-sm'
              )}
            >
              {msg.content ? (
                <p className="whitespace-pre-wrap">{msg.content}</p>
              ) : (
                msg.isStreaming && (
                  <span className="inline-flex gap-1 items-center py-1">
                    <span className="w-1.5 h-1.5 bg-zinc-500 rounded-full animate-bounce [animation-delay:0ms]" />
                    <span className="w-1.5 h-1.5 bg-zinc-500 rounded-full animate-bounce [animation-delay:150ms]" />
                    <span className="w-1.5 h-1.5 bg-zinc-500 rounded-full animate-bounce [animation-delay:300ms]" />
                  </span>
                )
              )}
              {msg.isStreaming && msg.content && (
                <span className="inline-block w-0.5 h-4 bg-indigo-400 ml-0.5 animate-pulse align-middle" />
              )}
              {!msg.isStreaming && (
                <p className={clsx('text-[10px] mt-1.5', msg.role === 'user' ? 'text-indigo-300' : 'text-zinc-600')}>
                  {format(new Date(msg.timestamp), 'HH:mm')}
                </p>
              )}
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="px-4 pb-4 pt-2 border-t border-zinc-800 shrink-0">
        <div className="flex items-end gap-2 bg-zinc-800 rounded-xl px-3 py-2">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKey}
            placeholder="Message Chinki… (Enter to send)"
            rows={1}
            className="flex-1 bg-transparent resize-none outline-none text-sm text-zinc-200 placeholder-zinc-600 max-h-32"
          />
          <button
            onClick={send}
            disabled={!input.trim() || wsStatus !== 'connected'}
            className="p-1.5 rounded-lg bg-indigo-600 text-white disabled:opacity-30 hover:bg-indigo-700 transition-colors"
          >
            <Send size={15} />
          </button>
        </div>
        <p className="text-[10px] text-zinc-700 text-center mt-2">
          Responses stream word-by-word · Shift+Enter for new line
        </p>
      </div>
    </div>
  )
}
