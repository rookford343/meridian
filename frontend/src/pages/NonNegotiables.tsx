import { useState, useEffect } from 'react'
import { api, ApiError } from '../api/client.js'
import type { NonNegotiable } from '../api/client.js'

const CATEGORIES: NonNegotiable['category'][] = ['family', 'health', 'learning', 'faith', 'recovery', 'other']
const RECURRENCES: NonNegotiable['recurrence'][] = ['daily', 'weekdays', 'weekends', 'weekly', 'custom']

const CATEGORY_BADGE: Record<NonNegotiable['category'], string> = {
  family: 'badge-blue',
  health: 'badge-green',
  learning: 'badge-amber',
  faith: 'badge-amber',
  recovery: 'badge-green',
  other: 'badge-blue',
}

type FormState = {
  title: string
  category: NonNegotiable['category']
  time_block: string
  recurrence: NonNegotiable['recurrence']
  min_duration_minutes: string
  notes: string
}

const DEFAULT_FORM: FormState = {
  title: '',
  category: 'family',
  time_block: '',
  recurrence: 'daily',
  min_duration_minutes: '',
  notes: '',
}

function formToPayload(form: FormState) {
  return {
    title: form.title.trim(),
    category: form.category,
    time_block: form.time_block.trim() || null,
    recurrence: form.recurrence,
    custom_days: [] as string[],
    min_duration_minutes: form.min_duration_minutes ? Number(form.min_duration_minutes) : null,
    notes: form.notes.trim() || null,
  }
}

export default function NonNegotiables() {
  const [items, setItems] = useState<NonNegotiable[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState<FormState>(DEFAULT_FORM)
  const [saving, setSaving] = useState(false)
  const [editId, setEditId] = useState<number | null>(null)

  useEffect(() => {
    api.nonNegotiables.list()
      .then(setItems)
      .catch((e: ApiError) => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  function openAdd() {
    setForm(DEFAULT_FORM)
    setEditId(null)
    setError(null)
    setShowForm(true)
  }

  function openEdit(item: NonNegotiable) {
    setForm({
      title: item.title,
      category: item.category,
      time_block: item.time_block ?? '',
      recurrence: item.recurrence,
      min_duration_minutes: item.min_duration_minutes?.toString() ?? '',
      notes: item.notes ?? '',
    })
    setEditId(item.id)
    setError(null)
    setShowForm(true)
  }

  async function handleSave() {
    if (!form.title.trim()) { setError('Title is required'); return }
    setSaving(true)
    setError(null)
    try {
      if (editId !== null) {
        const updated = await api.nonNegotiables.update(editId, formToPayload(form))
        setItems(prev => prev.map(i => i.id === editId ? updated : i))
      } else {
        const created = await api.nonNegotiables.create(formToPayload(form))
        setItems(prev => [...prev, created])
      }
      setShowForm(false)
    } catch (e) {
      setError((e as ApiError).message)
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(id: number) {
    try {
      await api.nonNegotiables.delete(id)
      setItems(prev => prev.filter(i => i.id !== id))
    } catch (e) {
      setError((e as ApiError).message)
    }
  }

  if (loading) return <div className="card max-w-2xl text-gray-500">Loading…</div>

  return (
    <div className="max-w-2xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Non-Negotiables</h1>
          <p className="text-sm text-gray-500 mt-0.5">The things your schedule must protect.</p>
        </div>
        <button onClick={openAdd} className="btn-primary">+ Add</button>
      </div>

      {error && !showForm && (
        <div className="mb-4 p-3 rounded-lg bg-red-50 dark:bg-[#321a1a] text-red-700 dark:text-red-300 text-sm">
          {error}
        </div>
      )}

      {items.length === 0 && !showForm ? (
        <div className="card text-center py-12">
          <p className="text-gray-400 mb-4">No non-negotiables yet. Add the things your schedule must protect.</p>
          <button onClick={openAdd} className="btn-primary">Add your first non-negotiable</button>
        </div>
      ) : (
        <div className="space-y-3 mb-6">
          {items.map(item => (
            <div key={item.id} className="card flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <span className="font-semibold">{item.title}</span>
                  <span className={CATEGORY_BADGE[item.category]}>{item.category}</span>
                </div>
                <div className="text-sm text-gray-500 flex flex-wrap gap-3">
                  {item.time_block && <span>{item.time_block}</span>}
                  <span className="capitalize">{item.recurrence}</span>
                  {item.min_duration_minutes && <span>{item.min_duration_minutes} min</span>}
                </div>
                {item.notes && (
                  <p className="text-sm text-gray-400 mt-1 truncate">{item.notes}</p>
                )}
              </div>
              <div className="flex gap-2 shrink-0">
                <button
                  onClick={() => openEdit(item)}
                  className="text-sm text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 px-1"
                >
                  Edit
                </button>
                <button
                  onClick={() => handleDelete(item.id)}
                  className="text-sm text-gray-400 hover:text-red-500 px-1"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Form (inline at bottom or as add form) */}
      {showForm && (
        <div className="card border-2 border-indigo-200 dark:border-indigo-900">
          <h3 className="font-semibold mb-4">{editId !== null ? 'Edit' : 'New'} Non-Negotiable</h3>
          <div className="space-y-4">
            <div>
              <label className="label">Title</label>
              <input
                className="input"
                placeholder="e.g. Family dinner, Morning workout"
                value={form.title}
                onChange={e => setForm(prev => ({ ...prev, title: e.target.value }))}
                autoFocus
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Category</label>
                <select
                  className="input"
                  value={form.category}
                  onChange={e => setForm(prev => ({ ...prev, category: e.target.value as NonNegotiable['category'] }))}
                >
                  {CATEGORIES.map(c => (
                    <option key={c} value={c} className="capitalize">{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Recurrence</label>
                <select
                  className="input"
                  value={form.recurrence}
                  onChange={e => setForm(prev => ({ ...prev, recurrence: e.target.value as NonNegotiable['recurrence'] }))}
                >
                  {RECURRENCES.map(r => (
                    <option key={r} value={r} className="capitalize">{r}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Time Block (optional)</label>
                <input
                  className="input"
                  placeholder="e.g. 6:30 PM, 6:00 AM"
                  value={form.time_block}
                  onChange={e => setForm(prev => ({ ...prev, time_block: e.target.value }))}
                />
              </div>
              <div>
                <label className="label">Min Duration (minutes, optional)</label>
                <input
                  className="input"
                  type="number"
                  min={0}
                  placeholder="30"
                  value={form.min_duration_minutes}
                  onChange={e => setForm(prev => ({ ...prev, min_duration_minutes: e.target.value }))}
                />
              </div>
            </div>

            <div>
              <label className="label">Notes (optional)</label>
              <input
                className="input"
                placeholder="Any context worth remembering"
                value={form.notes}
                onChange={e => setForm(prev => ({ ...prev, notes: e.target.value }))}
              />
            </div>

            {error && (
              <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
            )}

            <div className="flex gap-3">
              <button onClick={handleSave} disabled={saving} className="btn-primary">
                {saving ? 'Saving…' : editId !== null ? 'Save Changes' : 'Add'}
              </button>
              <button
                onClick={() => { setShowForm(false); setError(null) }}
                className="btn-secondary"
                disabled={saving}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
