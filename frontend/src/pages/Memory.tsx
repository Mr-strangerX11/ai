import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Brain, Plus, Trash2, Search } from 'lucide-react'
import { getMemory, addMemory, deleteMemory, searchMemory } from '../api/client'
import type { Memory } from '../types'

const mockMemory: Memory[] = [
  { id: 1, category: 'fact', key: 'user_name', value: 'Suruchi' },
  { id: 2, category: 'fact', key: 'company', value: 'Chinki IT Solutions' },
  { id: 3, category: 'preference', key: 'language', value: 'Nepali' },
  { id: 4, category: 'customer', key: 'ram_sharma_company', value: 'Ram Enterprises, web dev client since Jan 2024' },
  { id: 5, category: 'fact', key: 'tech_stack', value: 'React, FastAPI, PostgreSQL, Docker' },
]

const catColor: Record<string, string> = {
  fact: 'bg-blue-900/40 text-blue-400',
  preference: 'bg-purple-900/40 text-purple-400',
  customer: 'bg-green-900/40 text-green-400',
  task: 'bg-amber-900/40 text-amber-400',
}

export default function MemoryPage() {
  const qc = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [search, setSearch] = useState('')
  const [searchResults, setSearchResults] = useState<Memory[]>([])
  const [form, setForm] = useState({ category: 'fact', key: '', value: '' })

  const { data: memories = mockMemory } = useQuery({
    queryKey: ['memory'],
    queryFn: () => getMemory().then((r) => r.data).catch(() => mockMemory),
    initialData: mockMemory,
  })

  const addMut = useMutation({
    mutationFn: addMemory,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['memory'] }); setShowForm(false); setForm({ category: 'fact', key: '', value: '' }) },
  })

  const deleteMut = useMutation({
    mutationFn: deleteMemory,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['memory'] }),
  })

  const doSearch = async () => {
    if (!search) return
    const res = await searchMemory(search)
    setSearchResults(res.data.results ?? [])
  }

  const display = searchResults.length > 0 ? searchResults : memories

  return (
    <div className="p-6 space-y-6 max-w-4xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2"><Brain size={22} className="text-indigo-400" /> Memory</h1>
          <p className="text-sm text-zinc-500 mt-1">What Chinki remembers about you</p>
        </div>
        <button onClick={() => setShowForm(true)} className="flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium">
          <Plus size={15} /> Add Memory
        </button>
      </div>

      {/* Semantic Search */}
      <div className="flex gap-2">
        <div className="flex-1 flex items-center gap-2 bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2">
          <Search size={14} className="text-zinc-500" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && doSearch()}
            placeholder="Semantic search memory… (Enter)"
            className="flex-1 bg-transparent text-sm text-zinc-200 placeholder-zinc-600 outline-none" />
        </div>
        {searchResults.length > 0 && (
          <button onClick={() => { setSearch(''); setSearchResults([]) }} className="px-3 py-2 text-xs text-zinc-500 hover:text-zinc-300">Clear</button>
        )}
      </div>

      {/* Memory Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {display.map((m) => (
          <div key={m.id} className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 flex items-start justify-between gap-3 group">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1.5">
                <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${catColor[m.category] ?? 'bg-zinc-800 text-zinc-400'}`}>{m.category}</span>
                <span className="text-xs font-mono text-zinc-500 truncate">{m.key}</span>
              </div>
              <p className="text-sm text-zinc-300">{m.value}</p>
            </div>
            <button onClick={() => deleteMut.mutate(m.id)} className="text-zinc-700 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all shrink-0 mt-0.5">
              <Trash2 size={13} />
            </button>
          </div>
        ))}
      </div>

      {/* Add Form */}
      {showForm && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 w-full max-w-md">
            <h2 className="text-lg font-semibold text-white mb-5">Add Memory</h2>
            <div className="space-y-3">
              <div>
                <label className="text-xs text-zinc-500 mb-1 block">Category</label>
                <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-zinc-200 outline-none focus:border-indigo-500">
                  {['fact', 'preference', 'customer', 'task'].map((c) => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs text-zinc-500 mb-1 block">Key</label>
                <input value={form.key} onChange={(e) => setForm({ ...form, key: e.target.value })}
                  placeholder="e.g. user_name, server_ip"
                  className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-zinc-200 outline-none focus:border-indigo-500" />
              </div>
              <div>
                <label className="text-xs text-zinc-500 mb-1 block">Value</label>
                <textarea value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} rows={3}
                  className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-zinc-200 outline-none focus:border-indigo-500 resize-none" />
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
