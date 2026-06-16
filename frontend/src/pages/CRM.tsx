import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Search, Trash2, TrendingUp, Users, Target, DollarSign } from 'lucide-react'
import { clsx } from 'clsx'
import { getCustomers, addCustomer, updateCustomer, deleteCustomer } from '../api/client'
import type { Customer } from '../types'

const STAGES = ['prospect', 'qualified', 'proposal', 'negotiation', 'won', 'lost'] as const
const stageColor: Record<string, string> = {
  prospect: 'bg-zinc-700 text-zinc-300',
  qualified: 'bg-blue-900/50 text-blue-400',
  proposal: 'bg-purple-900/50 text-purple-400',
  negotiation: 'bg-amber-900/50 text-amber-400',
  won: 'bg-green-900/50 text-green-400',
  lost: 'bg-red-900/50 text-red-400',
}

const mockCustomers: Customer[] = [
  { id: 1, name: 'Ram Sharma', email: 'ram@example.com', phone: '9801234567', company: 'Ram Enterprises', status: 'active', pipeline_stage: 'won', total_value: 85000, created_at: '2024-01-15' },
  { id: 2, name: 'Sita Thapa', email: 'sita@example.com', phone: '9812345678', company: 'Thapa IT', status: 'lead', pipeline_stage: 'proposal', total_value: 45000, created_at: '2024-02-20' },
  { id: 3, name: 'Hari Bhandari', email: 'hari@example.com', company: 'Bhandari Co', status: 'active', pipeline_stage: 'negotiation', total_value: 120000, created_at: '2024-03-10' },
  { id: 4, name: 'Gita KC', email: 'gita@example.com', phone: '9823456789', status: 'lead', pipeline_stage: 'prospect', total_value: 0, created_at: '2024-04-05' },
]

const emptyForm = { name: '', email: '', phone: '', company: '', pipeline_stage: 'prospect', total_value: 0 }

export default function CRM() {
  const qc = useQueryClient()
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(emptyForm)

  const { data: customers = mockCustomers } = useQuery({
    queryKey: ['customers'],
    queryFn: () => getCustomers().then((r) => r.data).catch(() => mockCustomers),
    initialData: mockCustomers,
  })

  const addMut = useMutation({
    mutationFn: addCustomer,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['customers'] }); setShowForm(false); setForm(emptyForm) },
  })

  const deleteMut = useMutation({
    mutationFn: deleteCustomer,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['customers'] }),
  })

  const stageMut = useMutation({
    mutationFn: ({ id, stage }: { id: number; stage: string }) =>
      updateCustomer(id, { pipeline_stage: stage }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['customers'] }),
  })

  const filtered = customers.filter((c) =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.email.toLowerCase().includes(search.toLowerCase()) ||
    (c.company ?? '').toLowerCase().includes(search.toLowerCase())
  )

  const totalRevenue = customers.filter((c) => c.pipeline_stage === 'won').reduce((s, c) => s + c.total_value, 0)
  const pipelineValue = customers.filter((c) => !['won', 'lost'].includes(c.pipeline_stage)).reduce((s, c) => s + c.total_value, 0)

  return (
    <div className="p-6 space-y-6 max-w-7xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2"><Users size={22} className="text-indigo-400" /> CRM</h1>
          <p className="text-sm text-zinc-500 mt-1">Customers, leads & pipeline</p>
        </div>
        <button onClick={() => setShowForm(true)} className="flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium">
          <Plus size={15} /> Add Customer
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Customers', value: customers.length, icon: Users, color: 'text-indigo-400' },
          { label: 'Active Leads', value: customers.filter((c) => c.status === 'lead').length, icon: Target, color: 'text-amber-400' },
          { label: 'Won Revenue', value: `Rs ${(totalRevenue / 1000).toFixed(0)}k`, icon: TrendingUp, color: 'text-green-400' },
          { label: 'Pipeline Value', value: `Rs ${(pipelineValue / 1000).toFixed(0)}k`, icon: DollarSign, color: 'text-purple-400' },
        ].map((s) => (
          <div key={s.label} className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 flex items-center gap-3">
            <s.icon size={18} className={s.color} />
            <div>
              <p className="text-xs text-zinc-500">{s.label}</p>
              <p className="text-lg font-semibold text-white">{s.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Pipeline Kanban */}
      <div>
        <h2 className="text-sm font-semibold text-zinc-400 mb-3">Sales Pipeline</h2>
        <div className="flex gap-3 overflow-x-auto pb-2">
          {STAGES.map((stage) => {
            const stageCustomers = customers.filter((c) => c.pipeline_stage === stage)
            return (
              <div key={stage} className="min-w-[180px] bg-zinc-900 border border-zinc-800 rounded-xl p-3">
                <div className="flex items-center justify-between mb-3">
                  <span className={clsx('text-xs font-medium px-2 py-0.5 rounded-full capitalize', stageColor[stage])}>{stage}</span>
                  <span className="text-xs text-zinc-600">{stageCustomers.length}</span>
                </div>
                <div className="space-y-2">
                  {stageCustomers.map((c) => (
                    <div key={c.id} className="bg-zinc-800 rounded-lg p-2.5">
                      <p className="text-xs font-medium text-zinc-200">{c.name}</p>
                      <p className="text-[10px] text-zinc-500">{c.company}</p>
                      {c.total_value > 0 && <p className="text-[10px] text-green-400 mt-1">Rs {c.total_value.toLocaleString()}</p>}
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Customer Table */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-zinc-800 flex items-center gap-3">
          <Search size={15} className="text-zinc-500" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customers…"
            className="bg-transparent text-sm text-zinc-200 placeholder-zinc-600 outline-none flex-1"
          />
        </div>
        <table className="w-full">
          <thead>
            <tr className="border-b border-zinc-800 text-left">
              {['Name', 'Company', 'Pipeline', 'Value', 'Action'].map((h) => (
                <th key={h} className="px-4 py-2.5 text-[11px] text-zinc-500 font-medium uppercase tracking-wider">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.map((c) => (
              <tr key={c.id} className="border-b border-zinc-800/50 hover:bg-zinc-800/30 transition-colors">
                <td className="px-4 py-3">
                  <p className="text-sm font-medium text-zinc-200">{c.name}</p>
                  <p className="text-xs text-zinc-500">{c.email}</p>
                </td>
                <td className="px-4 py-3 text-sm text-zinc-400">{c.company ?? '—'}</td>
                <td className="px-4 py-3">
                  <select
                    value={c.pipeline_stage}
                    onChange={(e) => stageMut.mutate({ id: c.id, stage: e.target.value })}
                    className={clsx('text-xs px-2 py-1 rounded-full border-0 outline-none cursor-pointer', stageColor[c.pipeline_stage])}
                  >
                    {STAGES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </td>
                <td className="px-4 py-3 text-sm text-zinc-300">
                  {c.total_value > 0 ? `Rs ${c.total_value.toLocaleString()}` : '—'}
                </td>
                <td className="px-4 py-3">
                  <button onClick={() => deleteMut.mutate(c.id)} className="text-zinc-600 hover:text-red-400 transition-colors">
                    <Trash2 size={14} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 w-full max-w-md">
            <h2 className="text-lg font-semibold text-white mb-5">Add Customer</h2>
            <div className="space-y-3">
              {[
                { key: 'name', label: 'Name *', type: 'text' },
                { key: 'email', label: 'Email *', type: 'email' },
                { key: 'phone', label: 'Phone', type: 'text' },
                { key: 'company', label: 'Company', type: 'text' },
                { key: 'total_value', label: 'Deal Value (Rs)', type: 'number' },
              ].map((f) => (
                <div key={f.key}>
                  <label className="text-xs text-zinc-500 mb-1 block">{f.label}</label>
                  <input
                    type={f.type}
                    value={(form as Record<string, string | number>)[f.key]}
                    onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                    className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-zinc-200 outline-none focus:border-indigo-500"
                  />
                </div>
              ))}
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={() => setShowForm(false)} className="flex-1 py-2 rounded-lg border border-zinc-700 text-sm text-zinc-400 hover:text-zinc-200">Cancel</button>
              <button onClick={() => addMut.mutate(form)} className="flex-1 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium">Add</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
