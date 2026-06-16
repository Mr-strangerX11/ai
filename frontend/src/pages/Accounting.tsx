import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, TrendingUp, TrendingDown, DollarSign } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import { clsx } from 'clsx'
import { getTransactions, addTransaction } from '../api/client'
import type { Transaction } from '../types'
import { format } from 'date-fns'

const CATEGORIES = {
  income: ['Web Development', 'App Development', 'Consulting', 'Support', 'Training', 'Other'],
  expense: ['Hosting', 'Software', 'Marketing', 'Office', 'Salary', 'Tools', 'Other'],
}

const mockTx: Transaction[] = [
  { id: 1, type: 'income', amount: 45000, category: 'Web Development', description: 'Website for Ram Enterprises', date: '2024-06-01' },
  { id: 2, type: 'expense', amount: 3500, category: 'Hosting', description: 'VPS server monthly', date: '2024-06-02' },
  { id: 3, type: 'income', amount: 25000, category: 'App Development', description: 'Mobile app feature', date: '2024-06-05' },
  { id: 4, type: 'expense', amount: 2000, category: 'Software', description: 'Adobe CC subscription', date: '2024-06-08' },
  { id: 5, type: 'income', amount: 15000, category: 'Support', description: 'Quarterly support contract', date: '2024-06-10' },
  { id: 6, type: 'expense', amount: 5000, category: 'Marketing', description: 'Facebook ads', date: '2024-06-12' },
]

const monthlyChart = [
  { month: 'Jan', income: 35000, expense: 12000 },
  { month: 'Feb', income: 42000, expense: 15000 },
  { month: 'Mar', income: 28000, expense: 11000 },
  { month: 'Apr', income: 51000, expense: 18000 },
  { month: 'May', income: 38000, expense: 14000 },
  { month: 'Jun', income: 85000, expense: 10500 },
]

const emptyForm = { type: 'income' as 'income' | 'expense', amount: '', category: '', description: '', date: new Date().toISOString().slice(0, 10) }

export default function Accounting() {
  const qc = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(emptyForm)

  const { data: transactions = mockTx } = useQuery({
    queryKey: ['transactions'],
    queryFn: () => getTransactions().then((r) => r.data).catch(() => mockTx),
    initialData: mockTx,
  })

  const addMut = useMutation({
    mutationFn: addTransaction,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['transactions'] }); setShowForm(false); setForm(emptyForm) },
  })

  const totalIncome = transactions.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0)
  const totalExpense = transactions.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0)
  const profit = totalIncome - totalExpense

  return (
    <div className="p-6 space-y-6 max-w-7xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2"><DollarSign size={22} className="text-green-400" /> Accounting</h1>
          <p className="text-sm text-zinc-500 mt-1">Income, expenses & profit/loss</p>
        </div>
        <button onClick={() => setShowForm(true)} className="flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium">
          <Plus size={15} /> Add Transaction
        </button>
      </div>

      {/* P&L Summary */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 flex items-center gap-3">
          <div className="p-2 rounded-lg bg-green-500/10"><TrendingUp size={18} className="text-green-400" /></div>
          <div>
            <p className="text-xs text-zinc-500">Total Income</p>
            <p className="text-xl font-bold text-green-400">Rs {totalIncome.toLocaleString()}</p>
          </div>
        </div>
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 flex items-center gap-3">
          <div className="p-2 rounded-lg bg-red-500/10"><TrendingDown size={18} className="text-red-400" /></div>
          <div>
            <p className="text-xs text-zinc-500">Total Expenses</p>
            <p className="text-xl font-bold text-red-400">Rs {totalExpense.toLocaleString()}</p>
          </div>
        </div>
        <div className={clsx('bg-zinc-900 border rounded-xl p-4 flex items-center gap-3', profit >= 0 ? 'border-green-800/50' : 'border-red-800/50')}>
          <div className={clsx('p-2 rounded-lg', profit >= 0 ? 'bg-green-500/10' : 'bg-red-500/10')}>
            <DollarSign size={18} className={profit >= 0 ? 'text-green-400' : 'text-red-400'} />
          </div>
          <div>
            <p className="text-xs text-zinc-500">Net Profit</p>
            <p className={clsx('text-xl font-bold', profit >= 0 ? 'text-green-400' : 'text-red-400')}>
              Rs {Math.abs(profit).toLocaleString()}
            </p>
          </div>
        </div>
      </div>

      {/* Chart */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
        <h2 className="text-sm font-semibold text-zinc-300 mb-4">Monthly Income vs Expense (Rs)</h2>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={monthlyChart} barGap={4}>
            <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
            <XAxis dataKey="month" tick={{ fill: '#71717a', fontSize: 11 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill: '#71717a', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => `${v / 1000}k`} />
            <Tooltip
              contentStyle={{ backgroundColor: '#18181b', border: '1px solid #3f3f46', borderRadius: 8 }}
              formatter={(v: number, name: string) => [`Rs ${v.toLocaleString()}`, name === 'income' ? 'Income' : 'Expense']}
            />
            <Bar dataKey="income" fill="#22c55e" radius={[4, 4, 0, 0]} />
            <Bar dataKey="expense" fill="#ef4444" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Transactions */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-zinc-800">
          <h2 className="text-sm font-semibold text-zinc-300">Transactions</h2>
        </div>
        <table className="w-full">
          <thead>
            <tr className="border-b border-zinc-800 text-left">
              {['Date', 'Description', 'Category', 'Type', 'Amount'].map((h) => (
                <th key={h} className="px-4 py-2.5 text-[11px] text-zinc-500 font-medium uppercase tracking-wider">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {transactions.map((t) => (
              <tr key={t.id} className="border-b border-zinc-800/50 hover:bg-zinc-800/30">
                <td className="px-4 py-3 text-xs text-zinc-500">{t.date}</td>
                <td className="px-4 py-3 text-sm text-zinc-300">{t.description}</td>
                <td className="px-4 py-3 text-xs text-zinc-500">{t.category}</td>
                <td className="px-4 py-3">
                  <span className={clsx('text-xs px-2 py-0.5 rounded-full font-medium',
                    t.type === 'income' ? 'bg-green-900/40 text-green-400' : 'bg-red-900/40 text-red-400'
                  )}>{t.type}</span>
                </td>
                <td className={clsx('px-4 py-3 text-sm font-medium', t.type === 'income' ? 'text-green-400' : 'text-red-400')}>
                  {t.type === 'income' ? '+' : '-'}Rs {t.amount.toLocaleString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add Form */}
      {showForm && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 w-full max-w-md">
            <h2 className="text-lg font-semibold text-white mb-5">Add Transaction</h2>
            <div className="space-y-3">
              <div>
                <label className="text-xs text-zinc-500 mb-1 block">Type</label>
                <div className="flex gap-2">
                  {(['income', 'expense'] as const).map((t) => (
                    <button key={t} onClick={() => setForm({ ...form, type: t, category: '' })}
                      className={clsx('flex-1 py-2 rounded-lg text-sm font-medium border transition-colors capitalize',
                        form.type === t ? (t === 'income' ? 'bg-green-600/20 border-green-600 text-green-400' : 'bg-red-600/20 border-red-600 text-red-400') : 'border-zinc-700 text-zinc-500'
                      )}>{t}</button>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-xs text-zinc-500 mb-1 block">Amount (Rs)</label>
                <input type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })}
                  className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-zinc-200 outline-none focus:border-indigo-500" />
              </div>
              <div>
                <label className="text-xs text-zinc-500 mb-1 block">Category</label>
                <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-zinc-200 outline-none focus:border-indigo-500">
                  <option value="">Select…</option>
                  {CATEGORIES[form.type].map((c) => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs text-zinc-500 mb-1 block">Description</label>
                <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-zinc-200 outline-none focus:border-indigo-500" />
              </div>
              <div>
                <label className="text-xs text-zinc-500 mb-1 block">Date</label>
                <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })}
                  className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-zinc-200 outline-none focus:border-indigo-500" />
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={() => setShowForm(false)} className="flex-1 py-2 rounded-lg border border-zinc-700 text-sm text-zinc-400 hover:text-zinc-200">Cancel</button>
              <button onClick={() => addMut.mutate(form)} className="flex-1 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium">Save</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
