import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard, MessageSquare, Mic, Users, Receipt,
  FileText, CheckSquare, Bot, Settings, Wallet, Brain, MessageCircle
} from 'lucide-react'
import { clsx } from 'clsx'
import { useStore } from '../store'

const nav = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/chat', icon: MessageSquare, label: 'Chat' },
  { to: '/voice', icon: Mic, label: 'Voice' },
  { to: '/agents', icon: Bot, label: 'AI Agents' },
  { label: 'BUSINESS', divider: true },
  { to: '/crm', icon: Users, label: 'CRM' },
  { to: '/accounting', icon: Wallet, label: 'Accounting' },
  { to: '/invoices', icon: Receipt, label: 'Invoices' },
  { to: '/tasks', icon: CheckSquare, label: 'Tasks' },
  { to: '/whatsapp', icon: MessageCircle, label: 'WhatsApp' },
  { label: 'SYSTEM', divider: true },
  { to: '/memory', icon: Brain, label: 'Memory' },
  { to: '/settings', icon: Settings, label: 'Settings' },
]

export default function Sidebar() {
  const userName = useStore((s) => s.userName)

  return (
    <aside className="w-56 bg-zinc-900 border-r border-zinc-800 flex flex-col shrink-0">
      <div className="px-4 py-5 border-b border-zinc-800">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white font-bold text-sm">C</div>
          <div>
            <p className="text-sm font-semibold text-white">Chinki AI</p>
            <p className="text-[10px] text-zinc-500">AI Employee</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 px-2 py-3 space-y-0.5 overflow-y-auto">
        {nav.map((item, i) => {
          if ('divider' in item && item.divider) {
            return (
              <p key={i} className="px-2 pt-4 pb-1 text-[10px] font-semibold text-zinc-600 tracking-widest">
                {item.label}
              </p>
            )
          }
          const Icon = item.icon!
          return (
            <NavLink
              key={item.to}
              to={item.to!}
              end={item.to === '/'}
              className={({ isActive }) =>
                clsx(
                  'flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm transition-colors',
                  isActive
                    ? 'bg-indigo-600/20 text-indigo-400'
                    : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800'
                )
              }
            >
              <Icon size={15} />
              {item.label}
            </NavLink>
          )
        })}
      </nav>

      <div className="px-4 py-3 border-t border-zinc-800">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-full bg-indigo-500/30 flex items-center justify-center text-indigo-400 text-xs font-bold">
            {userName.charAt(0).toUpperCase()}
          </div>
          <div>
            <p className="text-xs font-medium text-zinc-200">{userName}</p>
            <p className="text-[10px] text-zinc-500">Owner</p>
          </div>
        </div>
      </div>
    </aside>
  )
}
