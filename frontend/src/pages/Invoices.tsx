import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, CheckCircle, Clock, Receipt, Download, Mail, MessageCircle } from 'lucide-react'
import { clsx } from 'clsx'
import { getInvoices, createInvoice, markInvoicePaid, api } from '../api/client'
import type { Invoice } from '../types'

const mockInvoices: Invoice[] = [
  { id: 1, invoice_number: 'INV-20240601-A1B2', client_name: 'Ram Sharma', client_email: 'ram@example.com', amount: 45000, tax: 5850, total: 50850, description: 'Website Development', status: 'paid', created_at: '2024-06-01' },
  { id: 2, invoice_number: 'INV-20240610-C3D4', client_name: 'Sita Thapa', client_email: 'sita@example.com', amount: 25000, tax: 3250, total: 28250, description: 'Mobile App Feature', status: 'unpaid', created_at: '2024-06-10' },
  { id: 3, invoice_number: 'INV-20240615-E5F6', client_name: 'Hari Bhandari', amount: 15000, tax: 1950, total: 16950, description: 'Support Contract', status: 'unpaid', created_at: '2024-06-15' },
]

const emptyForm = { client_name: '', client_email: '', amount: '', description: '', tax_percent: '13' }

export default function Invoices() {
  const qc = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(emptyForm)

  const { data: invoices = mockInvoices } = useQuery({
    queryKey: ['invoices'],
    queryFn: () => getInvoices().then((r) => r.data).catch(() => mockInvoices),
    initialData: mockInvoices,
  })

  const createMut = useMutation({
    mutationFn: createInvoice,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['invoices'] }); setShowForm(false); setForm(emptyForm) },
  })

  const paidMut = useMutation({
    mutationFn: markInvoicePaid,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['invoices'] }),
  })

  const totalUnpaid = invoices.filter((i) => i.status === 'unpaid').reduce((s, i) => s + i.total, 0)
  const totalPaid = invoices.filter((i) => i.status === 'paid').reduce((s, i) => s + i.total, 0)

  return (
    <div className="p-6 space-y-6 max-w-5xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2"><Receipt size={22} className="text-amber-400" /> Invoices</h1>
          <p className="text-sm text-zinc-500 mt-1">Manage and track invoices</p>
        </div>
        <button onClick={() => setShowForm(true)} className="flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium">
          <Plus size={15} /> New Invoice
        </button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-red-900/20 border border-red-800/40 rounded-xl p-4 flex items-center gap-3">
          <Clock size={18} className="text-red-400" />
          <div>
            <p className="text-xs text-red-300">Unpaid</p>
            <p className="text-xl font-bold text-red-400">Rs {totalUnpaid.toLocaleString()}</p>
          </div>
        </div>
        <div className="bg-green-900/20 border border-green-800/40 rounded-xl p-4 flex items-center gap-3">
          <CheckCircle size={18} className="text-green-400" />
          <div>
            <p className="text-xs text-green-300">Paid</p>
            <p className="text-xl font-bold text-green-400">Rs {totalPaid.toLocaleString()}</p>
          </div>
        </div>
      </div>

      {/* Invoice List */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-zinc-800 text-left">
              {['Invoice #', 'Client', 'Description', 'Amount', 'Tax', 'Total', 'Status', ''].map((h) => (
                <th key={h} className="px-4 py-2.5 text-[11px] text-zinc-500 font-medium uppercase tracking-wider">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {invoices.map((inv) => (
              <tr key={inv.id} className="border-b border-zinc-800/50 hover:bg-zinc-800/30 transition-colors">
                <td className="px-4 py-3 text-xs font-mono text-zinc-400">{inv.invoice_number}</td>
                <td className="px-4 py-3">
                  <p className="text-sm font-medium text-zinc-200">{inv.client_name}</p>
                  {inv.client_email && <p className="text-xs text-zinc-500">{inv.client_email}</p>}
                </td>
                <td className="px-4 py-3 text-sm text-zinc-400 max-w-[160px] truncate">{inv.description}</td>
                <td className="px-4 py-3 text-sm text-zinc-300">Rs {inv.amount.toLocaleString()}</td>
                <td className="px-4 py-3 text-sm text-zinc-500">Rs {inv.tax.toLocaleString()}</td>
                <td className="px-4 py-3 text-sm font-semibold text-white">Rs {inv.total.toLocaleString()}</td>
                <td className="px-4 py-3">
                  <span className={clsx('text-xs px-2 py-0.5 rounded-full font-medium',
                    inv.status === 'paid' ? 'bg-green-900/40 text-green-400' : 'bg-amber-900/40 text-amber-400'
                  )}>{inv.status}</span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    {inv.status === 'unpaid' && (
                      <button onClick={() => paidMut.mutate(inv.id)} className="text-xs text-indigo-400 hover:text-indigo-300 transition-colors">
                        Mark Paid
                      </button>
                    )}
                    <a
                      href={`/api/invoices/${inv.id}/pdf`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-zinc-600 hover:text-zinc-300 transition-colors"
                      title="Download PDF"
                    >
                      <Download size={13} />
                    </a>
                    {inv.client_email && (
                      <button
                        onClick={() => api.post(`/email/invoice/${inv.id}`).then(() => alert('Email sent!')).catch((e) => alert(e.response?.data?.detail ?? 'Error'))}
                        className="text-zinc-600 hover:text-blue-400 transition-colors"
                        title="Email invoice"
                      >
                        <Mail size={13} />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Create Invoice Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 w-full max-w-md">
            <h2 className="text-lg font-semibold text-white mb-5">Create Invoice</h2>
            <div className="space-y-3">
              {[
                { key: 'client_name', label: 'Client Name *' },
                { key: 'client_email', label: 'Client Email' },
                { key: 'description', label: 'Description *' },
                { key: 'amount', label: 'Amount (Rs) *', type: 'number' },
                { key: 'tax_percent', label: 'Tax %', type: 'number' },
              ].map((f) => (
                <div key={f.key}>
                  <label className="text-xs text-zinc-500 mb-1 block">{f.label}</label>
                  <input
                    type={f.type ?? 'text'}
                    value={(form as Record<string, string>)[f.key]}
                    onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                    className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-zinc-200 outline-none focus:border-indigo-500"
                  />
                </div>
              ))}
              {form.amount && (
                <div className="bg-zinc-800 rounded-lg p-3 text-sm text-zinc-400">
                  Tax: Rs {Math.round(+form.amount * +form.tax_percent / 100).toLocaleString()}
                  {' · '}Total: Rs {Math.round(+form.amount * (1 + +form.tax_percent / 100)).toLocaleString()}
                </div>
              )}
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={() => setShowForm(false)} className="flex-1 py-2 rounded-lg border border-zinc-700 text-sm text-zinc-400 hover:text-zinc-200">Cancel</button>
              <button onClick={() => createMut.mutate(form)} className="flex-1 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium">Create</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
