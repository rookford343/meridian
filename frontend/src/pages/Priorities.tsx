import { useState, useEffect } from 'react'
import { api, ApiError } from '../api/client.js'
import type { Priority } from '../api/client.js'

const HORIZONS: Priority['horizon'][] = ['monthly', 'quarterly', 'annual']
const HORIZON_LABELS: Record<Priority['horizon'], string> = {
  monthly: 'Monthly',
  quarterly: 'Quarterly',
  annual: 'Annual',
}

const STATUS_BADGE: Record<Priority['status'], string> = {
  on_track: 'badge-green',
  at_risk: 'badge-amber',
  blocked: 'badge-red',
  complete: 'badge-blue',
}
const STATUS_LABELS: Record<Priority['status'], string> = {
  on_track: 'On Track',
  at_risk: 'At Risk',
  blocked: 'Blocked',
  complete: 'Complete',
}

const STATUSES: Priority['status'][] = ['on_track', 'at_risk', 'blocked', 'complete']

type FormState = {
  title: string
  horizon: Priority['horizon']
  period_label: string
  status: Priority['status']
  is_confidential: boolean
}

const DEFAULT_FORM: FormState = {
  title: '',
  horizon: 'quarterly',
  period_label: '',
  status: 'on_track',
  is_confidential: false,
}

type VerifyState = {
  id: number | string
  note: string
}

export default function Priorities() {
  const [items, setItems] = useState<Priority[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState<FormState>(DEFAULT_FORM)
  const [saving, setSaving] = useState(false)
  const [editId, setEditId] = useState<number | string | null>(null)
  const [verifying, setVerifying] = useState<VerifyState | null>(null)

  useEffect(() => {
    api.priorities.list()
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

  function openEdit(item: Priority) {
    if (item.is_confidential) return
    setForm({
      title: item.title,
      horizon: item.horizon,
      period_label: item.period_label,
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
        const updated = await api.priorities.update(editId, {
          title: form.title,
          horizon: form.horizon,
          period_label: form.period_label,
          status: form.status,
        })
        setItems(prev => prev.map(i => i.id === editId ? updated : i))
      } else {
        const created = await api.priorities.create({
          title: form.title,
          horizon: form.horizon,
          period_label: form.period_label,
          status: form.status,
          sort_order: 0,
          is_confidential: form.is_confidential,
        })
        setItems(prev => [...prev, created])
      }
      setShowForm(false)
    } catch (e) {
      setError((e as ApiError).message)
    } finally {
      setSaving(false)
    }
  }

  async function handleVerify() {
    if (!verifying) return
    setSaving(true)
    try {
      const updated = await api.priorities.verifyBoss(verifying.id, verifying.note)
      setItems(prev => prev.map(i => i.id === verifying.id ? updated : i))
      setVerifying(null)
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
      await api.priorities.delete(id)
      setItems(prev => prev.filter(i => i.id !== id))
    } catch (e) {
      setError((e as ApiError).message)
    }
  }

  async function cycleStatus(item: Priority) {
    if (item.is_confidential) return
    const next = STATUSES[(STATUSES.indexOf(item.status) + 1) % STATUSES.length]
    try {
      const updated = await api.priorities.update(item.id, { status: next })
      setItems(prev => prev.map(i => i.id === item.id ? updated : i))
    } catch (e) {
      setError((e as ApiError).message)
    }
  }

  if (loading) return <div className="card max-w-3xl text-gray-500">Loading…</div>

  const grouped = HORIZONS.map(h => ({
    horizon: h,
    items: items.filter(i => i.horizon === h),
  }))

  return (
    <div className="max-w-3xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Priorities</h1>
          <p className="text-sm text-gray-500 mt-0.5">Monthly, quarterly, and annual — with boss verification.</p>
        </div>
        <button onClick={openAdd} className="btn-primary">+ Add</button>
      </div>

      {error && !showForm && !verifying && (
        <div className="mb-4 p-3 rounded-lg bg-red-50 dark:bg-[#321a1a] text-red-700 dark:text-red-300 text-sm">
          {error}
        </div>
      )}

      {/* Grouped by horizon */}
      <div className="space-y-8 mb-6">
        {grouped.map(({ horizon, items: group }) => (
          <div key={horizon}>
            <h2 className="text-xs font-bold tracking-widest text-gray-400 uppercase mb-3">
              {HORIZON_LABELS[horizon]}
            </h2>
            {group.length === 0 ? (
              <p className="text-sm text-gray-400 italic pl-1">None yet.</p>
            ) : (
              <div className="space-y-2">
                {group.map(item => (
                  <div key={item.id} className="card flex items-start gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <span className="font-medium">{item.title}</span>
                        {item.is_confidential && (
                          <span className="text-xs text-gray-400">🔒 Confidential</span>
                        )}
                        {item.period_label && (
                          <span className="text-xs text-gray-400">{item.period_label}</span>
                        )}
                      </div>
                      <div className="flex items-center gap-3 flex-wrap">
                        <button
                          onClick={() => cycleStatus(item)}
                          className={`${STATUS_BADGE[item.status]} cursor-pointer`}
                          title="Click to cycle status"
                          disabled={!!item.is_confidential}
                        >
                          {STATUS_LABELS[item.status]}
                        </button>
                        {item.boss_verified ? (
                          <span className="text-xs text-green-600 dark:text-green-400">
                            ✓ Boss-verified
                            {item.boss_verified_at && ` ${new Date(item.boss_verified_at).toLocaleDateString()}`}
                          </span>
                        ) : !item.is_confidential && (
                          <button
                            onClick={() => setVerifying({ id: item.id, note: '' })}
                            className="text-xs text-amber-600 hover:text-amber-700 dark:text-amber-400 underline"
                          >
                            Mark boss-verified
                          </button>
                        )}
                      </div>
                      {item.boss_verified_note && (
                        <p className="text-xs text-gray-400 mt-1 italic">"{item.boss_verified_note}"</p>
                      )}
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
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Add/Edit form */}
      {showForm && (
        <div className="card border-2 border-indigo-200 dark:border-indigo-900">
          <h3 className="font-semibold mb-4">{editId !== null ? 'Edit Priority' : 'New Priority'}</h3>
          <div className="space-y-4">
            <div>
              <label className="label">Title</label>
              <input
                className="input"
                placeholder="e.g. Complete SOC 2 Type II audit prep"
                value={form.title}
                onChange={e => setForm(prev => ({ ...prev, title: e.target.value }))}
                autoFocus
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Horizon</label>
                <select
                  className="input"
                  value={form.horizon}
                  onChange={e => setForm(prev => ({ ...prev, horizon: e.target.value as Priority['horizon'] }))}
                >
                  {HORIZONS.map(h => (
                    <option key={h} value={h}>{HORIZON_LABELS[h]}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Period (optional)</label>
                <input
                  className="input"
                  placeholder="e.g. Q2 2026"
                  value={form.period_label}
                  onChange={e => setForm(prev => ({ ...prev, period_label: e.target.value }))}
                />
              </div>
            </div>
            <div>
              <label className="label">Initial Status</label>
              <select
                className="input"
                value={form.status}
                onChange={e => setForm(prev => ({ ...prev, status: e.target.value as Priority['status'] }))}
              >
                {STATUSES.map(s => (
                  <option key={s} value={s}>{STATUS_LABELS[s]}</option>
                ))}
              </select>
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
                {saving ? 'Saving…' : editId !== null ? 'Save' : 'Add Priority'}
              </button>
              <button onClick={() => { setShowForm(false); setError(null) }} className="btn-secondary" disabled={saving}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Boss-verify modal */}
      {verifying && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="card w-full max-w-md">
            <h3 className="font-semibold mb-2">Mark as Boss-Verified</h3>
            <p className="text-sm text-gray-500 mb-4">
              Record that your manager directed or confirmed this priority.
            </p>
            <div>
              <label className="label">Verification Note (optional)</label>
              <input
                className="input"
                placeholder="e.g. Confirmed by Sarah at our 1:1 on 5/14"
                value={verifying.note}
                onChange={e => setVerifying(prev => prev ? { ...prev, note: e.target.value } : null)}
                autoFocus
              />
            </div>
            {error && <p className="mt-3 text-sm text-red-600 dark:text-red-400">{error}</p>}
            <div className="flex gap-3 mt-4">
              <button onClick={handleVerify} disabled={saving} className="btn-primary">
                {saving ? 'Saving…' : 'Mark Verified'}
              </button>
              <button onClick={() => { setVerifying(null); setError(null) }} className="btn-secondary">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
