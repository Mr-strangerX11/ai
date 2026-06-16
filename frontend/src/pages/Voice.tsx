import { useState, useRef } from 'react'
import { Mic, MicOff, Volume2 } from 'lucide-react'
import { clsx } from 'clsx'
import { useStore } from '../store'
import { voiceTurn } from '../api/client'

type Status = 'idle' | 'listening' | 'processing' | 'speaking'

export default function Voice() {
  const [status, setStatus] = useState<Status>('idle')
  const [transcript, setTranscript] = useState('')
  const [reply, setReply] = useState('')
  const [error, setError] = useState('')
  const mediaRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const audioRef = useRef<HTMLAudioElement | null>(null)

  const { sessionId, userName, language, addMessage } = useStore()

  const startListening = async () => {
    setError('')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const recorder = new MediaRecorder(stream)
      chunksRef.current = []
      recorder.ondataavailable = (e) => chunksRef.current.push(e.data)
      recorder.onstop = () => processAudio(stream)
      recorder.start()
      mediaRef.current = recorder
      setStatus('listening')
    } catch {
      setError('Microphone access denied.')
    }
  }

  const stopListening = () => {
    mediaRef.current?.stop()
    setStatus('processing')
  }

  const processAudio = async (stream: MediaStream) => {
    stream.getTracks().forEach((t) => t.stop())
    const blob = new Blob(chunksRef.current, { type: 'audio/webm' })

    try {
      const res = await voiceTurn(blob, sessionId, userName)
      const transcript = res.headers['x-transcript'] ?? ''
      const aiReply = res.headers['x-reply'] ?? ''
      setTranscript(transcript)
      setReply(aiReply)
      addMessage('user', transcript)
      addMessage('assistant', aiReply)

      // Play audio response
      const url = URL.createObjectURL(res.data)
      const audio = new Audio(url)
      audioRef.current = audio
      setStatus('speaking')
      audio.onended = () => {
        setStatus('idle')
        URL.revokeObjectURL(url)
      }
      audio.play()
    } catch {
      setError('Failed to process voice. Check your API key and server.')
      setStatus('idle')
    }
  }

  const stopSpeaking = () => {
    audioRef.current?.pause()
    setStatus('idle')
  }

  const handleOrb = () => {
    if (status === 'idle') startListening()
    else if (status === 'listening') stopListening()
    else if (status === 'speaking') stopSpeaking()
  }

  const statusText: Record<Status, string> = {
    idle: 'Tap to speak',
    listening: 'Listening…',
    processing: 'Thinking…',
    speaking: 'Speaking…',
  }

  const langLabels = { ne: 'नेपाली', en: 'English', hi: 'हिंदी' }

  return (
    <div className="flex flex-col items-center justify-center h-full gap-8 p-8">
      <div className="text-center">
        <h1 className="text-2xl font-bold text-white">Voice Assistant</h1>
        <p className="text-zinc-500 text-sm mt-1">Speak naturally in {langLabels[language]}</p>
      </div>

      {/* Orb */}
      <div className="relative flex items-center justify-center">
        {/* Ripple rings */}
        {(status === 'listening' || status === 'speaking') && (
          <>
            <div className="absolute w-48 h-48 rounded-full border border-indigo-500/30 animate-ping" />
            <div className="absolute w-56 h-56 rounded-full border border-indigo-500/20 animate-ping [animation-delay:0.3s]" />
          </>
        )}
        <button
          onClick={handleOrb}
          disabled={status === 'processing'}
          className={clsx(
            'w-36 h-36 rounded-full flex items-center justify-center transition-all duration-300 shadow-2xl',
            status === 'idle' && 'bg-indigo-600 hover:bg-indigo-700 hover:scale-105',
            status === 'listening' && 'bg-red-500 scale-110 animate-pulse-slow',
            status === 'processing' && 'bg-zinc-700 cursor-not-allowed',
            status === 'speaking' && 'bg-green-600 hover:bg-green-700'
          )}
        >
          {status === 'listening' ? (
            <MicOff size={40} className="text-white" />
          ) : status === 'speaking' ? (
            <Volume2 size={40} className="text-white" />
          ) : (
            <Mic size={40} className="text-white" />
          )}
        </button>
      </div>

      <p className="text-zinc-400 text-sm font-medium">{statusText[status]}</p>

      {/* Results */}
      {(transcript || reply) && (
        <div className="w-full max-w-md space-y-3">
          {transcript && (
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
              <p className="text-[10px] text-zinc-600 uppercase tracking-widest mb-1.5">You said</p>
              <p className="text-zinc-200 text-sm">{transcript}</p>
            </div>
          )}
          {reply && (
            <div className="bg-indigo-900/30 border border-indigo-800/50 rounded-xl p-4">
              <p className="text-[10px] text-indigo-500 uppercase tracking-widest mb-1.5">Chinki replied</p>
              <p className="text-zinc-200 text-sm">{reply}</p>
            </div>
          )}
        </div>
      )}

      {error && <p className="text-red-400 text-sm">{error}</p>}

      <p className="text-zinc-700 text-xs">Powered by Whisper + Claude + Edge TTS</p>
    </div>
  )
}
