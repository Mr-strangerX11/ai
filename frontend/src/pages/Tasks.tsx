import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Trash2, CheckSquare } from 'lucide-react'
import { clsx } from 'clsx'
import { getTasks, createTask, updateTask, deleteTask } from '../api/client'
import type { Task } from '../types'
import { format } from 'date-fns'

const COLS = [
  { key: 'pending', label: 'Pending', color: 'text-zinc-400' },
  { key: 'in_progress', label: 'In Progress', color: 'text-amber-400' },
  { key: 'done', label: 'Done', color: 'text-green-400' },
] as const

const mockTasks: Task[] = [
  { id: 1, title: 'Fix React login bug', description: 'Session not persisting after refresh', status: 'in_progress', created_at: '2024-06-14' },
  { id: 2, title: 'Send invoice to Sita', status: 'pending', due_at: '2024-06-20', created_at: '2024-06-13' },
  { id: 3, title: 'Deploy new website', status: 'pending', created_at: '2024-06-12' },
  { id: 4, title: 'Update portfolio', status: 'done', created_at: '2024-06-10' },
  { id: 5, title: 'Call Hari about project', description: 'Discuss Q3 scope and timeline', status: 'pending', due_at: '2024-06-18', created_at: '2024-06-11' },
]

export default function Tasks() {
  const qc = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ title: '', description: '', due_at: '' })

  const { data: tasks = mockTasks } = useQuery({
    queryKey: ['tasks'],
    queryFn: () => getTasks().then((r) => r.data).catch(() => mockTasks),
    initialData: mockTasks,
  })

  const createMut = useMutation({
    mutationFn: createTask,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['tasks'] }); setShowForm(false); setForm({ title: '', description: '', due_at: '' }) },
  })

  const updateMut = useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) => updateTask(id, { status }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tasks'] }),
  })

  const deleteMut = useMutation({
    mutationFn: deleteTask,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tasks'] }),
  })

  const nextStatus = (current: string) =>
    current === 'pending' ? 'in_progress' : current === 'in_progress' ? 'done' : 'pending'

  return (
    <div className="p-6 space-y-6 max-w-5xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2"><CheckSquare size={22} className="text-amber-400" /> Tasks</h1>
          <p className="text-sm text-zinc-500 mt-1">{tasks.filter((t) => t.status !== 'done').length} open tasks</p>
        </div>
        <button onClick={() => setShowForm(true)} className="flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium">
          <Plus size={15} /> Add Task
        </button>
      </div>

      {/* Kanban */}
      <div className="grid grid-cols-3 gap-4">
        {COLS.map(({ key, label, color }) => {
          const colTasks = tasks.filter((t) => t.status === key)
          return (
            <div key={key} className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
              <div className="flex items-center justify-between mb-4">
                <h2 className={clsx('text-sm font-semibold', color)}>{label}</h2>
                <span className="text-xs text-zinc-600 bg-zinc-800 px-2 py-0.5 rounded-full">{colTasks.length}</span>
              </div>
              <div className="space-y-2.5">
                {colTasks.map((t) => (
                  <div key={t.id} className="bg-zinc-800 rounded-lg p-3 group">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm text-zinc-200 leading-snug">{t.title}</p>
                      <button onClick={() => deleteMut.mutate(t.id)} className="text-zinc-700 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all shrink-0">
                        <Trash2 size={12} />
                      </button>
                    </div>
                    {t.description && <p className="text-xs text-zinc-500 mt-1">{t.description}</p>}
                    {t.due_at && <p className="text-[10px] text-amber-500 mt-1.5">Due {t.due_at}</p>}
                    {key !== 'done' && (
                      <button
                        onClick={() => updateMut.mutate({ id: t.id, status: nextStatus(t.status) })}
                        className="mt-2 text-xs text-indigo-400 hover:text-indigo-300 transition-colors"
                      >
                        → {nextStatus(key) === 'in_progress' ? 'Start' : 'Complete'}
                      </button>
                    )}
                  </div>
                ))}
                {colTasks.length === 0 && (
                  <p className="text-xs text-zinc-700 text-center py-4">No tasks</p>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {/* Add Task Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 w-full max-w-md">
            <h2 className="text-lg font-semibold text-white mb-5">Add Task</h2>
            <div className="space-y-3">
              <div>
                <label className="text-xs text-zinc-500 mb-1 block">Title *</label>
                <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-zinc-200 outline-none focus:border-indigo-500" />
              </div>
              <div>
                <label className="text-xs text-zinc-500 mb-1 block">Description</label>
                <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3}
                  className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-zinc-200 outline-none focus:border-indigo-500 resize-none" />
              </div>
              <div>
                <label className="text-xs text-zinc-500 mb-1 block">Due Date</label>
                <input type="date" value={form.due_at} onChange={(e) => setForm({ ...form, due_at: e.target.value })}
                  className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-zinc-200 outline-none focus:border-indigo-500" />
              </div>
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
