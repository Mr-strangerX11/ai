import { useQuery } from '@tanstack/react-query'
import { TrendingUp, Users, CheckSquare, Receipt, Zap, MessageSquare, Mic, Bot } from 'lucide-react'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import StatCard from '../components/StatCard'
import { getDashboardStats } from '../api/client'
import { useNavigate } from 'react-router-dom'

const mockStats = {
  total_revenue: 245000,
  total_customers: 38,
  pending_tasks: 7,
  unpaid_invoices: 3,
  monthly_revenue: [
    { month: 'Jan', amount: 18000 },
    { month: 'Feb', amount: 22000 },
    { month: 'Mar', amount: 19000 },
    { month: 'Apr', amount: 31000 },
    { month: 'May', amount: 28000 },
    { month: 'Jun', amount: 35000 },
  ],
  recent_activity: [
    { text: 'Invoice INV-20240615 sent to Ram Sharma', time: '2m ago', type: 'invoice' },
    { text: 'New lead: Priya Tech Solutions', time: '18m ago', type: 'crm' },
    { text: 'Task "Fix login page bug" completed', time: '1h ago', type: 'task' },
    { text: 'Payment received: Rs 15,000 from Anita', time: '3h ago', type: 'payment' },
    { text: 'Chinki sent WhatsApp follow-up to 3 clients', time: '5h ago', type: 'message' },
  ],
}

const typeIcon: Record<string, string> = {
  invoice: '🧾',
  crm: '👤',
  task: '✅',
  payment: '💰',
  message: '💬',
}

const quickActions = [
  { label: 'New Chat', icon: MessageSquare, to: '/chat', color: 'bg-indigo-600 hover:bg-indigo-700' },
  { label: 'Voice Talk', icon: Mic, to: '/voice', color: 'bg-purple-600 hover:bg-purple-700' },
  { label: 'Run AI Agents', icon: Bot, to: '/agents', color: 'bg-green-600 hover:bg-green-700' },
  { label: 'New Invoice', icon: Receipt, to: '/invoices', color: 'bg-amber-600 hover:bg-amber-700' },
]

export default function Dashboard() {
  const navigate = useNavigate()
  const { data } = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => getDashboardStats().then((r) => r.data).catch(() => mockStats),
    initialData: mockStats,
  })

  return (
    <div className="p-6 space-y-6 max-w-7xl">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white flex items-center gap-2">
          <Zap size={22} className="text-indigo-400" /> Dashboard
        </h1>
        <p className="text-sm text-zinc-500 mt-1">Your AI business overview</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Revenue" value={`Rs ${(data.total_revenue / 1000).toFixed(0)}k`} icon={TrendingUp} trend={12} color="green" />
        <StatCard label="Customers" value={data.total_customers} icon={Users} trend={5} color="indigo" />
        <StatCard label="Pending Tasks" value={data.pending_tasks} icon={CheckSquare} color="amber" />
        <StatCard label="Unpaid Invoices" value={data.unpaid_invoices} icon={Receipt} color="red" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Revenue Chart */}
        <div className="lg:col-span-2 bg-zinc-900 border border-zinc-800 rounded-xl p-5">
          <h2 className="text-sm font-semibold text-zinc-300 mb-4">Monthly Revenue (Rs)</h2>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={data.monthly_revenue}>
              <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
              <XAxis dataKey="month" tick={{ fill: '#71717a', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#71717a', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => `${v / 1000}k`} />
              <Tooltip
                contentStyle={{ backgroundColor: '#18181b', border: '1px solid #3f3f46', borderRadius: 8 }}
                labelStyle={{ color: '#a1a1aa' }}
                itemStyle={{ color: '#818cf8' }}
                formatter={(v: number) => [`Rs ${v.toLocaleString()}`, 'Revenue']}
              />
              <Line type="monotone" dataKey="amount" stroke="#6366f1" strokeWidth={2.5} dot={{ fill: '#6366f1', r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Recent Activity */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
          <h2 className="text-sm font-semibold text-zinc-300 mb-4">Recent Activity</h2>
          <div className="space-y-3">
            {data.recent_activity.map((item, i) => (
              <div key={i} className="flex items-start gap-2.5">
                <span className="text-base mt-0.5">{typeIcon[item.type] ?? '•'}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-zinc-300 leading-snug">{item.text}</p>
                  <p className="text-[10px] text-zinc-600 mt-0.5">{item.time}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div>
        <h2 className="text-sm font-semibold text-zinc-400 mb-3">Quick Actions</h2>
        <div className="flex flex-wrap gap-3">
          {quickActions.map((a) => {
            const Icon = a.icon
            return (
              <button
                key={a.label}
                onClick={() => navigate(a.to)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium text-white transition-colors ${a.color}`}
              >
                <Icon size={15} />
                {a.label}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
