import { clsx } from 'clsx'
import type { LucideIcon } from 'lucide-react'

interface Props {
  label: string
  value: string | number
  icon: LucideIcon
  trend?: number
  color?: 'indigo' | 'green' | 'amber' | 'red'
}

const colors = {
  indigo: 'bg-indigo-500/10 text-indigo-400',
  green: 'bg-green-500/10 text-green-400',
  amber: 'bg-amber-500/10 text-amber-400',
  red: 'bg-red-500/10 text-red-400',
}

export default function StatCard({ label, value, icon: Icon, trend, color = 'indigo' }: Props) {
  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 flex items-start gap-4">
      <div className={clsx('p-2.5 rounded-lg', colors[color])}>
        <Icon size={18} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs text-zinc-500 mb-1">{label}</p>
        <p className="text-xl font-semibold text-white">{value}</p>
        {trend !== undefined && (
          <p className={clsx('text-xs mt-0.5', trend >= 0 ? 'text-green-400' : 'text-red-400')}>
            {trend >= 0 ? '+' : ''}{trend}% this month
          </p>
        )}
      </div>
    </div>
  )
}
