import { useState, useEffect } from 'react'
import { api, ApiError } from '../api/client.js'
import type { EnergyWindow } from '../api/client.js'

const ENERGY_TYPES = [
  { value: 'deep_work', label: 'Deep Work', color: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300' },
  { value: 'admin', label: 'Admin', color: 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300' },
  { value: 'meetings', label: 'Meetings', color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300' },
  { value: 'creative', label: 'Creative', color: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300' },
  { value: 'recovery', label: 'Recovery', color: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300' },
] as const

type EnergyType = EnergyWindow['energy_type']

const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const DAY_VALUES = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']

type FormState = {
  label: string
  energy_type: EnergyType
  days: string[]
  start_time: string
  end_time: string
}

const BLANK: FormState = {
  label: '',
  energy_type: 'deep_work',
  days: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'],
  start_time: '09:00',
  end_time: '11:00',
}

function colorForType(type: EnergyType) {
  return ENERGY_TYPES.find(t => t.value === type)?.color ?? ''
}

function labelForType(type: EnergyType) {
  return ENERGY_TYPES.find(t => t.value === type)?.label ?? type
}

export default function Energy() {
  const [windows, setWindows] = useState<EnergyWindow[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<EnergyWindow | null>(null)
  const [form, setForm] = useState<FormState>(BLANK)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api.energyWindows.list()
      .then(setWindows)
      .catch((e: ApiError) => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  function openCreate() {
    setForm(BLANK)
    setEditing(null)
    setShowForm(true)
    setError(null)
  }

  function openEdit(w: EnergyWindow) {
    setForm({
      label: w.label,
      energy_type: w.energy_type,
      days: w.days,
      start_time: w.start_time,
      end_time: w.end_time,
    })
    setEditing(w)
    setShowForm(true)
    setError(null)
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!form.label.trim()) { setError('Label is required'); return }
    if (!form.start_time || !form.end_time) { setError('Start and end time are required'); return }
    setSaving(true)
    setError(null)
    try {
      if (editing) {
        const updated = await api.energyWindows.update(editing.id, {
          label: form.label.trim(),
          energy_type: form.energy_type,
          days: form.days,
          start_time: form.start_time,
          end_time: form.end_time,
        })
        setWindows(prev => prev.map(w => w.id === updated.id ? updated : w))
      } else {
        const created = await api.energyWindows.create({
          label: form.label.trim(),
          energy_type: form.energy_type,
          days: form.days,
          start_time: form.start_time,
          end_time: form.end_time,
        })
        setWindows(prev => [...prev, created])
      }
      setShowForm(false)
    } catch (e) {
      setError((e as ApiError).message)
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(id: number) {
    await api.energyWindows.delete(id)
    setWindows(prev => prev.filter(w => w.id !== id))
  }

  function toggleDay(day: string) {
    setForm(prev => ({
      ...prev,
      days: prev.days.includes(day) ? prev.days.filter(d => d !== day) : [...prev.days, day],
    }))
  }

  if (loading) return <div className="card max-w-2xl text-gray-500">Loading…</div>

  const sorted = [...windows].sort((a, b) => a.start_time.localeCompare(b.start_time))

  return (
    <div className="max-w-2xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Energy Windows</h1>
          <p className="text-sm text-gray-500 mt-0.5">Block time for the kind of work that needs it.</p>
        </div>
        <button onClick={openCreate} className="btn-primary">+ Add window</button>
      </div>

      {error && !showForm && (
        <div className="mb-4 p-3 rounded-lg bg-red-50 dark:bg-[#321a1a] text-red-700 dark:text-red-300 text-sm">
          {error}
        </div>
      )}

      {sorted.length === 0 ? (
        <div className="card text-center py-10 text-gray-400">
          No energy windows yet. Block deep work time before meetings colonize your calendar.
        </div>
      ) : (
        <div className="space-y-3">
          {sorted.map(w => (
            <div key={w.id} className="card flex items-center gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${colorForType(w.energy_type)}`}>
                    {labelForType(w.energy_type)}
                  </span>
                  <span className="font-medium text-sm">{w.label}</span>
                </div>
                <p className="text-xs text-gray-500">
                  {w.start_time}–{w.end_time}
                  {w.days.length > 0 && (
                    <> · {w.days.map(d => d.slice(0, 3).charAt(0).toUpperCase() + d.slice(0, 3).slice(1)).join(', ')}</>
                  )}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button onClick={() => openEdit(w)} className="text-xs text-gray-400 hover:text-gray-700">Edit</button>
                <button onClick={() => handleDelete(w.id)} className="text-gray-300 hover:text-red-400 text-lg">×</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="card w-full max-w-lg">
            <h2 className="text-lg font-bold mb-4">{editing ? 'Edit Energy Window' : 'Add Energy Window'}</h2>

            {error && (
              <div className="mb-4 p-3 rounded-lg bg-red-50 dark:bg-[#321a1a] text-red-700 dark:text-red-300 text-sm">
                {error}
              </div>
            )}

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="label">Label</label>
                <input
                  className="input"
                  placeholder="Morning focus block"
                  value={form.label}
                  onChange={e => setForm(p => ({ ...p, label: e.target.value }))}
                  autoFocus
                />
              </div>

              <div>
                <label className="label">Type</label>
                <div className="flex flex-wrap gap-2">
                  {ENERGY_TYPES.map(t => (
                    <button
                      key={t.value}
                      type="button"
                      onClick={() => setForm(p => ({ ...p, energy_type: t.value }))}
                      className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
                        form.energy_type === t.value
                          ? t.color + ' ring-2 ring-offset-1 ring-current'
                          : 'bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-400'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Start time</label>
                  <input
                    className="input"
                    type="time"
                    value={form.start_time}
                    onChange={e => setForm(p => ({ ...p, start_time: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="label">End time</label>
                  <input
                    className="input"
                    type="time"
                    value={form.end_time}
                    onChange={e => setForm(p => ({ ...p, end_time: e.target.value }))}
                  />
                </div>
              </div>

              <div>
                <label className="label">Days</label>
                <div className="flex gap-2">
                  {DAY_LABELS.map((day, i) => (
                    <button
                      key={day}
                      type="button"
                      onClick={() => toggleDay(DAY_VALUES[i])}
                      className={`w-9 h-9 rounded-full text-sm font-medium transition-colors ${
                        form.days.includes(DAY_VALUES[i])
                          ? 'bg-indigo-500 text-white'
                          : 'bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-400'
                      }`}
                    >
                      {day[0]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button type="submit" disabled={saving} className="btn-primary">
                  {saving ? 'Saving…' : editing ? 'Save Changes' : 'Add Window'}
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
