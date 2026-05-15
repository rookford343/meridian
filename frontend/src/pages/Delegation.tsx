import { useState, useEffect } from 'react'
import { api, ApiError } from '../api/client.js'
import type { DelegationItem } from '../api/client.js'

const STATUS_LABELS: Record<DelegationItem['status'], string> = {
  active: 'Active',
  checking_in: 'Check-in Due',
  complete: 'Complete',
  returned: 'Returned',
}

const STATUS_COLORS: Record<DelegationItem['status'], string> = {
  active: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
  checking_in: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
  complete: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300',
  returned: 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300',
}

type FormState = {
  title: string
  delegated_to: string
  context: string
  expected_by: string
  check_in_frequency: string
  status: DelegationItem['status']
}

const BLANK: FormState = {
  title: '',
  delegated_to: '',
  context: '',
  expected_by: '',
  check_in_frequency: '',
  status: 'active',
}

export default function Delegation() {
  const [items, setItems] = useState<DelegationItem[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<DelegationItem | null>(null)
  const [form, setForm] = useState<FormState>(BLANK)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showAll, setShowAll] = useState(false)

  function load(all: boolean) {
    setLoading(true)
    api.delegation.list(all)
      .then(setItems)
      .catch((e: ApiError) => setError(e.message))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load(false) }, [])

  function openCreate() {
    setForm(BLANK)
    setEditing(null)
    setShowForm(true)
    setError(null)
  }

  function openEdit(item: DelegationItem) {
    setForm({
      title: item.title,
      delegated_to: item.delegated_to,
      context: item.context ?? '',
      expected_by: item.expected_by ?? '',
      check_in_frequency: item.check_in_frequency ?? '',
      status: item.status,
    })
    setEditing(item)
    setShowForm(true)
    setError(null)
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!form.title.trim()) { setError('Title is required'); return }
    if (!form.delegated_to.trim()) { setError('Delegated to is required'); return }
    setSaving(true)
    setError(null)
    try {
      if (editing) {
        const updated = await api.delegation.update(editing.id, {
          title: form.title.trim(),
          delegated_to: form.delegated_to.trim(),
          context: form.context.trim() || null,
          expected_by: form.expected_by || null,
          check_in_frequency: form.check_in_frequency.trim() || null,
          status: form.status,
        })
        setItems(prev => prev.map(i => i.id === updated.id ? updated : i))
      } else {
        const created = await api.delegation.create({
          title: form.title.trim(),
          delegated_to: form.delegated_to.trim(),
          context: form.context.trim() || null,
          expected_by: form.expected_by || null,
          check_in_frequency: form.check_in_frequency.trim() || null,
          status: form.status,
          last_checked_in: null,
          outcome_notes: null,
          linked_goal_id: null,
        })
        setItems(prev => [created, ...prev])
      }
      setShowForm(false)
    } catch (e) {
      setError((e as ApiError).message)
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(id: number) {
    await api.delegation.delete(id)
    setItems(prev => prev.filter(i => i.id !== id))
  }

  async function markCheckedIn(item: DelegationItem) {
    const today = new Date().toISOString().slice(0, 10)
    const updated = await api.delegation.update(item.id, { last_checked_in: today, status: 'active' })
    setItems(prev => prev.map(i => i.id === updated.id ? updated : i))
  }

  if (loading) return <div className="card max-w-2xl text-gray-500">Loading…</div>

  return (
    <div className="max-w-2xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Delegation</h1>
          <p className="text-sm text-gray-500 mt-0.5">What you've handed off, to whom, and when to check in.</p>
        </div>
        <button onClick={openCreate} className="btn-primary">+ Delegate</button>
      </div>

      {error && !showForm && (
        <div className="mb-4 p-3 rounded-lg bg-red-50 dark:bg-[#321a1a] text-red-700 dark:text-red-300 text-sm">
          {error}
        </div>
      )}

      <div className="flex gap-2 mb-4">
        <button
          onClick={() => { setShowAll(false); load(false) }}
          className={`text-sm px-3 py-1 rounded-full font-medium transition-colors ${!showAll ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300' : 'text-gray-500 hover:text-gray-700'}`}
        >
          Active
        </button>
        <button
          onClick={() => { setShowAll(true); load(true) }}
          className={`text-sm px-3 py-1 rounded-full font-medium transition-colors ${showAll ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300' : 'text-gray-500 hover:text-gray-700'}`}
        >
          All
        </button>
      </div>

      {items.length === 0 ? (
        <div className="card text-center py-10 text-gray-400">
          Nothing delegated yet. The best leaders hand off everything they can.
        </div>
      ) : (
        <div className="space-y-3">
          {items.map(item => (
            <div key={item.id} className="card">
              <div className="flex items-start gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <span className="font-medium text-sm">{item.title}</span>
                    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${STATUS_COLORS[item.status]}`}>
                      {STATUS_LABELS[item.status]}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500">
                    → {item.delegated_to}
                    {item.expected_by && <> · Due {item.expected_by}</>}
                    {item.check_in_frequency && <> · Check in {item.check_in_frequency}</>}
                    {item.last_checked_in && <> · Last checked {item.last_checked_in}</>}
                  </p>
                  {item.context && <p className="text-xs text-gray-400 mt-1 line-clamp-2">{item.context}</p>}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {item.status === 'active' && (
                    <button onClick={() => markCheckedIn(item)} className="text-xs text-indigo-500 hover:underline">
                      Checked in
                    </button>
                  )}
                  <button onClick={() => openEdit(item)} className="text-xs text-gray-400 hover:text-gray-700">
                    Edit
                  </button>
                  <button onClick={() => handleDelete(item.id)} className="text-gray-300 hover:text-red-400 text-lg">
                    ×
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="card w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <h2 className="text-lg font-bold mb-4">{editing ? 'Edit Delegation' : 'Delegate Something'}</h2>

            {error && (
              <div className="mb-4 p-3 rounded-lg bg-red-50 dark:bg-[#321a1a] text-red-700 dark:text-red-300 text-sm">
                {error}
              </div>
            )}

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="label">What was delegated</label>
                <input
                  className="input"
                  placeholder="Build the Q3 threat model"
                  value={form.title}
                  onChange={e => setForm(p => ({ ...p, title: e.target.value }))}
                  autoFocus
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Delegated to</label>
                  <input
                    className="input"
                    placeholder="Sarah Chen"
                    value={form.delegated_to}
                    onChange={e => setForm(p => ({ ...p, delegated_to: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="label">Expected by (optional)</label>
                  <input
                    className="input"
                    type="date"
                    value={form.expected_by}
                    onChange={e => setForm(p => ({ ...p, expected_by: e.target.value }))}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Check-in cadence (optional)</label>
                  <input
                    className="input"
                    placeholder="Weekly"
                    value={form.check_in_frequency}
                    onChange={e => setForm(p => ({ ...p, check_in_frequency: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="label">Status</label>
                  <select
                    className="input"
                    value={form.status}
                    onChange={e => setForm(p => ({ ...p, status: e.target.value as DelegationItem['status'] }))}
                  >
                    <option value="active">Active</option>
                    <option value="checking_in">Check-in Due</option>
                    <option value="complete">Complete</option>
                    <option value="returned">Returned</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="label">Context (optional)</label>
                <textarea
                  className="input resize-none"
                  rows={2}
                  placeholder="Why this was delegated, any background they need."
                  value={form.context}
                  onChange={e => setForm(p => ({ ...p, context: e.target.value }))}
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button type="submit" disabled={saving} className="btn-primary">
                  {saving ? 'Saving…' : editing ? 'Save Changes' : 'Delegate'}
                </button>
                <button
                  type="button"
                  onClick={() => { setShowForm(false); setError(null) }}
                  className="btn-secondary"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
