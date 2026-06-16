import { useState } from 'react'
import { Settings, Key, Mic, Globe, User, Save } from 'lucide-react'
import { useStore } from '../store'

const VOICES = [
  { value: 'ne-NP-HemkalaNeural', label: 'Nepali — Hemkala (Female)' },
  { value: 'ne-NP-SagarNeural', label: 'Nepali — Sagar (Male)' },
  { value: 'hi-IN-SwaraNeural', label: 'Hindi — Swara (Female)' },
  { value: 'en-US-JennyNeural', label: 'English — Jenny (Female)' },
  { value: 'en-US-GuyNeural', label: 'English — Guy (Male)' },
]

const WHISPER_MODELS = [
  { value: 'tiny', label: 'Tiny — fastest, less accurate' },
  { value: 'base', label: 'Base — recommended' },
  { value: 'small', label: 'Small — better accuracy' },
  { value: 'medium', label: 'Medium — high accuracy, slower' },
]

export default function SettingsPage() {
  const { userName, language, setUserName, setLanguage } = useStore()
  const [name, setName] = useState(userName)
  const [lang, setLang] = useState(language)
  const [saved, setSaved] = useState(false)

  const save = () => {
    setUserName(name)
    setLanguage(lang as 'ne' | 'en' | 'hi')
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const Section = ({ title, icon: Icon, children }: { title: string; icon: React.ElementType; children: React.ReactNode }) => (
    <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
      <div className="flex items-center gap-2 mb-4">
        <Icon size={16} className="text-indigo-400" />
        <h2 className="text-sm font-semibold text-zinc-300">{title}</h2>
      </div>
      {children}
    </div>
  )

  const Field = ({ label, sublabel, children }: { label: string; sublabel?: string; children: React.ReactNode }) => (
    <div className="flex items-center justify-between py-3 border-b border-zinc-800 last:border-0">
      <div>
        <p className="text-sm text-zinc-300">{label}</p>
        {sublabel && <p className="text-xs text-zinc-600 mt-0.5">{sublabel}</p>}
      </div>
      <div className="ml-4">{children}</div>
    </div>
  )

  const inputCls = "bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-1.5 text-sm text-zinc-200 outline-none focus:border-indigo-500 w-64"
  const maskKey = (key: string) => key ? key.slice(0, 8) + '•'.repeat(Math.max(0, key.length - 12)) + key.slice(-4) : ''

  return (
    <div className="p-6 space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-white flex items-center gap-2">
          <Settings size={22} className="text-zinc-400" /> Settings
        </h1>
        <p className="text-sm text-zinc-500 mt-1">Configure your AI assistant</p>
      </div>

      <Section title="Profile" icon={User}>
        <Field label="Your Name" sublabel="How Chinki addresses you">
          <input value={name} onChange={(e) => setName(e.target.value)} className={inputCls} />
        </Field>
        <Field label="Default Language" sublabel="Language for voice responses">
          <select value={lang} onChange={(e) => setLang(e.target.value as 'ne' | 'en' | 'hi')} className={inputCls}>
            <option value="ne">नेपाली (Nepali)</option>
            <option value="en">English</option>
            <option value="hi">हिंदी (Hindi)</option>
          </select>
        </Field>
      </Section>

      <Section title="API Keys" icon={Key}>
        <p className="text-xs text-zinc-600 mb-3">Set these in <code className="bg-zinc-800 px-1 rounded">backend/.env</code></p>
        <Field label="Anthropic API Key" sublabel="Required — powers Claude AI brain">
          <div className="flex items-center gap-2">
            <input readOnly value="sk-ant-••••••••••••" className={`${inputCls} text-zinc-600 cursor-not-allowed`} />
            <a href="https://console.anthropic.com" target="_blank" rel="noreferrer" className="text-xs text-indigo-400 hover:text-indigo-300 whitespace-nowrap">Get key →</a>
          </div>
        </Field>
        <Field label="WhatsApp Token" sublabel="Optional — for WhatsApp messaging">
          <input readOnly placeholder="Not configured" className={`${inputCls} text-zinc-600`} />
        </Field>
        <Field label="SMTP Email" sublabel="Optional — for sending emails">
          <input readOnly placeholder="Not configured" className={`${inputCls} text-zinc-600`} />
        </Field>
      </Section>

      <Section title="Voice" icon={Mic}>
        <Field label="TTS Voice" sublabel="Text-to-speech voice for responses">
          <select className={inputCls} defaultValue="ne-NP-HemkalaNeural">
            {VOICES.map((v) => <option key={v.value} value={v.value}>{v.label}</option>)}
          </select>
        </Field>
        <Field label="Whisper Model" sublabel="Larger = more accurate but slower">
          <select className={inputCls} defaultValue="base">
            {WHISPER_MODELS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
          </select>
        </Field>
        <Field label="Wake Words" sublabel="Comma-separated trigger phrases">
          <input defaultValue="hey chinki,chinki,hey assistant" className={inputCls} />
        </Field>
      </Section>

      <Section title="System" icon={Globe}>
        <Field label="Backend URL" sublabel="FastAPI server address">
          <input defaultValue="http://localhost:8000" className={inputCls} />
        </Field>
        <Field label="Version">
          <span className="text-xs text-zinc-500 bg-zinc-800 px-2 py-1 rounded">Chinki AI v1.0.0</span>
        </Field>
      </Section>

      <div className="flex items-center gap-3">
        <button onClick={save} className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium transition-colors">
          <Save size={15} /> Save Settings
        </button>
        {saved && <p className="text-sm text-green-400">✓ Saved</p>}
      </div>
    </div>
  )
}
