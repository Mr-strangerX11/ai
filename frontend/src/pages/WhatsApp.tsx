import { useState } from 'react'
import { MessageCircle, Send, Bell, Users, CheckCircle, AlertTriangle } from 'lucide-react'
import { api } from '../api/client'
import { clsx } from 'clsx'

type Tab = 'compose' | 'invoice' | 'reminder' | 'followup'

interface Result {
  ok: boolean
  message: string
}

const QUICK_TEMPLATES = [
  { label: 'Project Update', text: 'नमस्ते! तपाईंको project मा हाम्रो काम राम्रोसँग अगाडि बढिरहेको छ। कुनै प्रश्न भएमा सम्पर्क गर्नुहोस्।' },
  { label: 'Meeting Reminder', text: 'Reminder: Tomorrow we have a meeting at 10 AM. Please confirm your availability.' },
  { label: 'Delivery Notice', text: 'Good news! Your project has been completed and is ready for review. Please check and let us know.' },
  { label: 'Payment Thanks', text: '🙏 Thank you for the payment! We have received it and your invoice is now marked as paid.' },
]

export default function WhatsAppPage() {
  const [tab, setTab] = useState<Tab>('compose')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<Result | null>(null)

  const [compose, setCompose] = useState({ to: '', message: '' })
  const [invoice, setInvoice] = useState({ invoice_id: '', phone: '' })
  const [reminder, setReminder] = useState({ invoice_id: '', phone: '', days_overdue: '7' })
  const [followup, setFollowup] = useState({ to: '', client_name: '', project: '', message: '' })

  const call = async (path: string, body: object) => {
    setLoading(true)
    setResult(null)
    try {
      await api.post(path, body)
      setResult({ ok: true, message: '✅ Message sent successfully!' })
    } catch (e: any) {
      const msg = e.response?.data?.detail ?? e.message
      setResult({ ok: false, message: `❌ ${msg}` })
    } finally {
      setLoading(false)
    }
  }

  const tabs: { key: Tab; label: string; icon: React.ElementType }[] = [
    { key: 'compose', label: 'Compose', icon: MessageCircle },
    { key: 'invoice', label: 'Send Invoice', icon: Send },
    { key: 'reminder', label: 'Payment Reminder', icon: Bell },
    { key: 'followup', label: 'Follow-Up', icon: Users },
  ]

  const inputCls = "w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-zinc-200 outline-none focus:border-green-500 transition-colors"
  const labelCls = "text-xs text-zinc-500 mb-1.5 block"

  const configured = true // optimistic — backend validates

  return (
    <div className="p-6 space-y-6 max-w-3xl">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-green-500/20 flex items-center justify-center">
          <MessageCircle size={20} className="text-green-400" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-white">WhatsApp</h1>
          <p className="text-sm text-zinc-500">Business messaging via Meta Cloud API</p>
        </div>
        {!configured && (
          <div className="ml-auto flex items-center gap-2 text-xs text-amber-400 bg-amber-900/20 border border-amber-800/40 px-3 py-1.5 rounded-lg">
            <AlertTriangle size={13} />
            Add WHATSAPP_TOKEN to .env
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-zinc-900 border border-zinc-800 rounded-xl p-1">
        {tabs.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => { setTab(key); setResult(null) }}
            className={clsx(
              'flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-medium transition-colors',
              tab === key ? 'bg-green-600 text-white' : 'text-zinc-500 hover:text-zinc-300'
            )}
          >
            <Icon size={13} />
            {label}
          </button>
        ))}
      </div>

      {/* Tab: Compose */}
      {tab === 'compose' && (
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 space-y-4">
          <div>
            <label className={labelCls}>Phone Number (with country code)</label>
            <input placeholder="+977-9801234567" value={compose.to} onChange={(e) => setCompose({ ...compose, to: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Message</label>
            <textarea rows={4} value={compose.message} onChange={(e) => setCompose({ ...compose, message: e.target.value })}
              placeholder="Type your message…" className={`${inputCls} resize-none`} />
          </div>
          <div>
            <label className={labelCls}>Quick Templates</label>
            <div className="grid grid-cols-2 gap-2">
              {QUICK_TEMPLATES.map((t) => (
                <button key={t.label} onClick={() => setCompose((c) => ({ ...c, message: t.text }))}
                  className="text-left text-xs px-3 py-2 bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 rounded-lg text-zinc-400 hover:text-zinc-200 transition-colors">
                  {t.label}
                </button>
              ))}
            </div>
          </div>
          <button onClick={() => call('/whatsapp/send', compose)} disabled={loading || !compose.to || !compose.message}
            className="w-full py-2.5 rounded-lg bg-green-600 hover:bg-green-700 text-white text-sm font-medium disabled:opacity-40 transition-colors flex items-center justify-center gap-2">
            <Send size={15} /> {loading ? 'Sending…' : 'Send Message'}
          </button>
        </div>
      )}

      {/* Tab: Invoice */}
      {tab === 'invoice' && (
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 space-y-4">
          <div>
            <label className={labelCls}>Invoice ID (from Invoices page)</label>
            <input type="number" placeholder="e.g. 1" value={invoice.invoice_id} onChange={(e) => setInvoice({ ...invoice, invoice_id: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Client WhatsApp Number</label>
            <input placeholder="+977-9801234567" value={invoice.phone} onChange={(e) => setInvoice({ ...invoice, phone: e.target.value })} className={inputCls} />
          </div>
          <div className="bg-zinc-800 rounded-lg p-3 text-xs text-zinc-500">
            Will send: invoice number, amount due, and payment instructions via WhatsApp.
          </div>
          <button onClick={() => call('/whatsapp/invoice', { invoice_id: +invoice.invoice_id, phone: invoice.phone })}
            disabled={loading || !invoice.invoice_id || !invoice.phone}
            className="w-full py-2.5 rounded-lg bg-green-600 hover:bg-green-700 text-white text-sm font-medium disabled:opacity-40 transition-colors flex items-center justify-center gap-2">
            <Send size={15} /> {loading ? 'Sending…' : 'Send Invoice via WhatsApp'}
          </button>
        </div>
      )}

      {/* Tab: Payment Reminder */}
      {tab === 'reminder' && (
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 space-y-4">
          <div>
            <label className={labelCls}>Invoice ID</label>
            <input type="number" placeholder="e.g. 2" value={reminder.invoice_id} onChange={(e) => setReminder({ ...reminder, invoice_id: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Client WhatsApp Number</label>
            <input placeholder="+977-9801234567" value={reminder.phone} onChange={(e) => setReminder({ ...reminder, phone: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Days Overdue</label>
            <input type="number" value={reminder.days_overdue} onChange={(e) => setReminder({ ...reminder, days_overdue: e.target.value })} className={inputCls} />
          </div>
          <button onClick={() => call(`/whatsapp/reminder?invoice_id=${reminder.invoice_id}&phone=${encodeURIComponent(reminder.phone)}&days_overdue=${reminder.days_overdue}`, {})}
            disabled={loading || !reminder.invoice_id || !reminder.phone}
            className="w-full py-2.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-sm font-medium disabled:opacity-40 transition-colors flex items-center justify-center gap-2">
            <Bell size={15} /> {loading ? 'Sending…' : 'Send Reminder'}
          </button>
        </div>
      )}

      {/* Tab: Follow-Up */}
      {tab === 'followup' && (
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 space-y-4">
          {[
            { key: 'to', label: 'WhatsApp Number', placeholder: '+977-9801234567' },
            { key: 'client_name', label: 'Client Name', placeholder: 'Ram Sharma' },
            { key: 'project', label: 'Project Name', placeholder: 'Company Website' },
          ].map((f) => (
            <div key={f.key}>
              <label className={labelCls}>{f.label}</label>
              <input placeholder={f.placeholder} value={(followup as Record<string, string>)[f.key]}
                onChange={(e) => setFollowup({ ...followup, [f.key]: e.target.value })} className={inputCls} />
            </div>
          ))}
          <div>
            <label className={labelCls}>Message</label>
            <textarea rows={3} value={followup.message} onChange={(e) => setFollowup({ ...followup, message: e.target.value })}
              placeholder="What do you want to follow up about?" className={`${inputCls} resize-none`} />
          </div>
          <button onClick={() => call('/whatsapp/followup', followup)}
            disabled={loading || !followup.to || !followup.message}
            className="w-full py-2.5 rounded-lg bg-green-600 hover:bg-green-700 text-white text-sm font-medium disabled:opacity-40 transition-colors flex items-center justify-center gap-2">
            <Users size={15} /> {loading ? 'Sending…' : 'Send Follow-Up'}
          </button>
        </div>
      )}

      {/* Result */}
      {result && (
        <div className={clsx(
          'flex items-center gap-2 px-4 py-3 rounded-xl text-sm',
          result.ok ? 'bg-green-900/30 border border-green-800/50 text-green-300' : 'bg-red-900/30 border border-red-800/50 text-red-300'
        )}>
          {result.ok ? <CheckCircle size={16} /> : <AlertTriangle size={16} />}
          {result.message}
        </div>
      )}

      {/* Setup Guide */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
        <p className="text-xs font-semibold text-zinc-400 mb-2">Setup Guide</p>
        <ol className="space-y-1 text-xs text-zinc-600 list-decimal list-inside">
          <li>Go to <span className="text-zinc-400">developers.facebook.com</span> → Create App → WhatsApp</li>
          <li>Get your <span className="text-zinc-400">Phone Number ID</span> and <span className="text-zinc-400">Permanent Access Token</span></li>
          <li>Add to <code className="bg-zinc-800 px-1 rounded">backend/.env</code>: <code className="bg-zinc-800 px-1 rounded">WHATSAPP_TOKEN=...</code> and <code className="bg-zinc-800 px-1 rounded">WHATSAPP_PHONE_ID=...</code></li>
          <li>Restart the backend server</li>
        </ol>
      </div>
    </div>
  )
}
