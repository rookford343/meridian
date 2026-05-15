import { useState, useEffect } from 'react'
import { api, ApiError } from '../api/client.js'
import type { Goal } from '../api/client.js'

const CATEGORIES: Goal['category'][] = ['work', 'personal', 'idp']
const CATEGORY_LABELS: Record<Goal['category'], string> = {
  work: 'Work',
  personal: 'Personal',
  idp: 'IDP',
}
const STATUSES: Goal['status'][] = ['active', 'paused', 'complete', 'dropped']
const STATUS_LABELS: Record<Goal['status'], string> = {
  active: 'Active',
  paused: 'Paused',
  complete: 'Complete',
  dropped: 'Dropped',
}

type FormState = {
  category: Goal['category']
  title: string
  description: string
  why: string
  success_looks_like: string
  target_date: string
  status: Goal['status']
  is_confidential: boolean
}

const DEFAULT_FORM: FormState = {
  category: 'work',
  title: '',
  description: '',
  why: '',
  success_looks_like: '',
  target_date: '',
  status: 'active',
  is_confidential: false,
}

export default function Goals() {
  const [items, setItems] = useState<Goal[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<Goal['category']>('work')
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState<FormState>(DEFAULT_FORM)
  const [saving, setSaving] = useState(false)
  const [editId, setEditId] = useState<number | string | null>(null)
  const [expandedId, setExpandedId] = useState<number | string | null>(null)

  useEffect(() => {
    api.goals.list()
      .then(setItems)
      .catch((e: ApiError) => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  function openAdd() {
    setForm({ ...DEFAULT_FORM, category: activeTab })
    setEditId(null)
    setError(null)
    setShowForm(true)
  }

  function openEdit(item: Goal) {
    if (item.is_confidential) return
    setForm({
      category: item.category,
      title: item.title,
      description: item.description ?? '',
      why: item.why ?? '',
      success_looks_like: item.success_looks_like ?? '',
      target_date: item.target_date ?? '',
      status: item.status,
      is_confidential: false,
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
        const updated = await api.goals.update(editId, {
          category: form.category,
          title: form.title,
          description: form.description || null,
          why: form.why || null,
          success_looks_like: form.success_looks_like || null,
          target_date: form.target_date || null,
          status: form.status,
        })
        setItems(prev => prev.map(i => i.id === editId ? updated : i))
      } else {
        const created = await api.goals.create({
          category: form.category,
          title: form.title,
          description: form.description || null,
          why: form.why || null,
          success_looks_like: form.success_looks_like || null,
          target_date: form.target_date || null,
          status: form.status,
          linked_book_ids: [],
          is_confidential: form.is_confidential,
        })
        setItems(prev => [...prev, created])
        setActiveTab(form.category)
      }
      setShowForm(false)
    } catch (e) {
      setError((e as ApiError).message)
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(id: number | string) {
    if (typeof id === 'string') {
      setItems(prev => prev.filter(i => i.id !== id))
      return
    }
    try {
      await api.goals.delete(id)
      setItems(prev => prev.filter(i => i.id !== id))
    } catch (e) {
      setError((e as ApiError).message)
    }
  }

  async function cycleStatus(item: Goal) {
    if (item.is_confidential) return
    const active = STATUSES.filter(s => s !== 'dropped')
    const curr = active.indexOf(item.status as typeof active[number])
    const next = curr === -1 ? active[0] : active[(curr + 1) % active.length]
    try {
      const updated = await api.goals.update(item.id, { status: next })
      setItems(prev => prev.map(i => i.id === item.id ? updated : i))
    } catch (e) {
      setError((e as ApiError).message)
    }
  }

  if (loading) return <div className="card max-w-3xl text-gray-500">Loading…</div>

  const tabItems = items.filter(i => i.category === activeTab)

  return (
    <div className="max-w-3xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Goals</h1>
          <p className="text-sm text-gray-500 mt-0.5">Work, personal, and IDP goals with success criteria.</p>
        </div>
        <button onClick={openAdd} className="btn-primary">+ Add</button>
      </div>

      {error && !showForm && (
        <div className="mb-4 p-3 rounded-lg bg-red-50 dark:bg-[#321a1a] text-red-700 dark:text-red-300 text-sm">
          {error}
        </div>
      )}

      {/* Tab bar */}
      <div className="flex gap-1 mb-6 bg-gray-100 dark:bg-[#272b38] p-1 rounded-lg w-fit">
        {CATEGORIES.map(cat => {
          const count = items.filter(i => i.category === cat && i.status === 'active').length
          return (
            <button
              key={cat}
              onClick={() => setActiveTab(cat)}
              className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${
                activeTab === cat
                  ? 'bg-white dark:bg-[#1f2330] text-gray-900 dark:text-[#c4ccd8] shadow-sm'
                  : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300'
              }`}
            >
              {CATEGORY_LABELS[cat]}
              {count > 0 && (
                <span className="ml-1.5 text-xs text-gray-400">{count}</span>
              )}
            </button>
          )
        })}
      </div>

      {/* Goal list */}
      {tabItems.length === 0 && !showForm ? (
        <div className="card text-center py-10">
          <p className="text-gray-400 mb-3">No {CATEGORY_LABELS[activeTab].toLowerCase()} goals yet.</p>
          <button onClick={openAdd} className="btn-primary">Add a goal</button>
        </div>
      ) : (
        <div className="space-y-3 mb-6">
          {tabItems.map(item => {
            const expanded = expandedId === item.id
            return (
              <div key={item.id} className="card">
                <div className="flex items-start gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <button
                        onClick={() => setExpandedId(expanded ? null : item.id)}
                        className="font-medium text-left hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                      >
                        {item.title}
                      </button>
                      {item.is_confidential && (
                        <span className="text-xs text-gray-400">🔒</span>
                      )}
                    </div>
                    <div className="flex items-center gap-3 flex-wrap">
                      <button
                        onClick={() => cycleStatus(item)}
                        className={`text-xs px-2 py-0.5 rounded-full font-medium cursor-pointer ${
                          item.status === 'active' ? 'bg-green-100 text-green-800 dark:bg-[#1a3328] dark:text-[#68b88e]' :
                          item.status === 'paused' ? 'bg-amber-100 text-amber-800 dark:bg-[#2e2010] dark:text-[#c49a45]' :
                          item.status === 'complete' ? 'bg-blue-100 text-blue-800 dark:bg-[#182438] dark:text-[#6090cc]' :
                          'bg-gray-100 text-gray-600 dark:bg-[#2c3040] dark:text-gray-400'
                        }`}
                        title="Click to cycle status"
                        disabled={!!item.is_confidential}
                      >
                        {STATUS_LABELS[item.status]}
                      </button>
                      {item.target_date && (
                        <span className="text-xs text-gray-400">Due {item.target_date}</span>
                      )}
                    </div>
                  </div>
                  {!item.is_confidential && (
                    <div className="flex gap-2 shrink-0">
                      <button onClick={() => openEdit(item)} className="text-sm text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 px-1">Edit</button>
                      <button onClick={() => handleDelete(item.id)} className="text-sm text-gray-400 hover:text-red-500 px-1">Delete</button>
                    </div>
                  )}
                  {item.is_confidential && (
                    <button onClick={() => handleDelete(item.id)} className="text-sm text-gray-400 hover:text-red-500 px-1 shrink-0">Remove</button>
                  )}
                </div>
                {expanded && (
                  <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-800 space-y-3 text-sm">
                    {item.why && (
                      <div>
                        <span className="font-medium text-gray-500 dark:text-gray-400">Why: </span>
                        <span className="text-gray-700 dark:text-gray-300">{item.why}</span>
                      </div>
                    )}
                    {item.description && (
                      <div>
                        <span className="font-medium text-gray-500 dark:text-gray-400">Description: </span>
                        <span className="text-gray-700 dark:text-gray-300">{item.description}</span>
                      </div>
                    )}
                    {item.success_looks_like && (
                      <div>
                        <span className="font-medium text-gray-500 dark:text-gray-400">Success looks like: </span>
                        <span className="text-gray-700 dark:text-gray-300">{item.success_looks_like}</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* Add/Edit form */}
      {showForm && (
        <div className="card border-2 border-indigo-200 dark:border-indigo-900">
          <h3 className="font-semibold mb-4">{editId !== null ? 'Edit Goal' : 'New Goal'}</h3>
          <div className="space-y-4">
            {editId === null && (
              <div>
                <label className="label">Category</label>
                <div className="flex gap-2">
                  {CATEGORIES.map(cat => (
                    <button
                      key={cat}
                      onClick={() => setForm(prev => ({ ...prev, category: cat }))}
                      className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                        form.category === cat
                          ? 'bg-indigo-600 text-white'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-[#272b38] dark:text-gray-300'
                      }`}
                    >
                      {CATEGORY_LABELS[cat]}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <div>
              <label className="label">Title</label>
              <input
                className="input"
                placeholder="e.g. Complete CISO Certificate at Carnegie Mellon"
                value={form.title}
                onChange={e => setForm(prev => ({ ...prev, title: e.target.value }))}
                autoFocus
              />
            </div>
            <div>
              <label className="label">Why this goal? (optional)</label>
              <input
                className="input"
                placeholder="The motivation behind it"
                value={form.why}
                onChange={e => setForm(prev => ({ ...prev, why: e.target.value }))}
              />
            </div>
            <div>
              <label className="label">Success looks like (optional)</label>
              <textarea
                className="input resize-none"
                rows={2}
                placeholder="How you'll know when you've hit it"
                value={form.success_looks_like}
                onChange={e => setForm(prev => ({ ...prev, success_looks_like: e.target.value }))}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Target Date (optional)</label>
                <input
                  className="input"
                  type="date"
                  value={form.target_date}
                  onChange={e => setForm(prev => ({ ...prev, target_date: e.target.value }))}
                />
              </div>
              <div>
                <label className="label">Status</label>
                <select
                  className="input"
                  value={form.status}
                  onChange={e => setForm(prev => ({ ...prev, status: e.target.value as Goal['status'] }))}
                >
                  {STATUSES.map(s => (
                    <option key={s} value={s}>{STATUS_LABELS[s]}</option>
                  ))}
                </select>
              </div>
            </div>
            {editId === null && (
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.is_confidential}
                  onChange={e => setForm(prev => ({ ...prev, is_confidential: e.target.checked }))}
                  className="rounded"
                />
                <span className="text-sm text-gray-700 dark:text-gray-300">
                  🔒 Confidential — store in session only, never saved to disk
                </span>
              </label>
            )}
            {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
            <div className="flex gap-3">
              <button onClick={handleSave} disabled={saving} className="btn-primary">
                {saving ? 'Saving…' : editId !== null ? 'Save' : 'Add Goal'}
              </button>
              <button onClick={() => { setShowForm(false); setError(null) }} className="btn-secondary" disabled={saving}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
