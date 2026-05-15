import { useState, useEffect } from 'react'
import { api, ApiError } from '../api/client.js'
import type { DistractionEntry, DistractionReport, Priority } from '../api/client.js'

const TYPES = [
  { value: 'fire_drill', label: 'Fire Drill' },
  { value: 'escalation', label: 'Escalation' },
  { value: 'meeting_request', label: 'Meeting Request' },
  { value: 'context_switch', label: 'Context Switch' },
  { value: 'admin', label: 'Admin' },
  { value: 'other', label: 'Other' },
] as const

type DistractionType = DistractionEntry['type']

const TYPE_COLORS: Record<DistractionType, string> = {
  fire_drill: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300',
  escalation: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300',
  meeting_request: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
  context_switch: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300',
  admin: 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300',
  other: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300',
}

const COLORS = ['#6366f1', '#f97316', '#3b82f6', '#eab308', '#6b7280', '#a855f7']

type FormState = {
  type: DistractionType
  description: string
  estimated_minutes: string
  was_necessary: '' | 'yes' | 'no'
  priority_displaced: string
}

const BLANK: FormState = {
  type: 'fire_drill',
  description: '',
  estimated_minutes: '15',
  was_necessary: '',
  priority_displaced: '',
}

export default function Distractions() {
  const [entries, setEntries] = useState<DistractionEntry[]>([])
  const [report, setReport] = useState<DistractionReport | null>(null)
  const [priorities, setPriorities] = useState<Priority[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState<FormState>(BLANK)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [tab, setTab] = useState<'log' | 'report'>('log')

  useEffect(() => {
    Promise.all([
      api.distractions.list(),
      api.distractions.report(),
      api.priorities.list(),
    ])
      .then(([e, r, p]) => {
        setEntries(e)
        setReport(r)
        setPriorities(p.filter(p => p.status !== 'complete'))
      })
      .catch((e: ApiError) => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault()
    const mins = Number(form.estimated_minutes)
    if (!form.description.trim()) { setError('Description is required.'); return }
    if (!mins || mins < 1) { setError('Duration must be at least 1 minute.'); return }
    setSaving(true)
    setError(null)
    try {
      const created = await api.distractions.create({
        type: form.type,
        description: form.description.trim(),
        estimated_minutes: mins,
        was_necessary: form.was_necessary === '' ? null : form.was_necessary === 'yes',
        priority_displaced: form.priority_displaced ? Number(form.priority_displaced) : null,
      })
      setEntries(prev => [created, ...prev])
      const newReport = await api.distractions.report()
      setReport(newReport)
      setForm(BLANK)
      setShowForm(false)
    } catch (e) {
      setError((e as ApiError).message)
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(id: number) {
    await api.distractions.delete(id)
    setEntries(prev => prev.filter(e => e.id !== id))
    const newReport = await api.distractions.report()
    setReport(newReport)
  }

  function formatMins(m: number) {
    if (m < 60) return `${m}m`
    const h = Math.floor(m / 60)
    const rem = m % 60
    return rem ? `${h}h ${rem}m` : `${h}h`
  }

  if (loading) return <div className="card max-w-2xl text-gray-500">Loading…</div>

  const maxMinutes = report ? Math.max(...report.by_type.map(r => r.total_minutes), 1) : 1

  return (
    <div className="max-w-2xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Distractions</h1>
          <p className="text-sm text-gray-500 mt-0.5">Log what pulled you off course. See the pattern.</p>
        </div>
        <button onClick={() => { setShowForm(true); setError(null) }} className="btn-primary">
          + Log distraction
        </button>
      </div>

      {error && !showForm && (
        <div className="mb-4 p-3 rounded-lg bg-red-50 dark:bg-[#321a1a] text-red-700 dark:text-red-300 text-sm">
          {error}
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 mb-6 border-b border-gray-200 dark:border-gray-700">
        {(['log', 'report'] as const).map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 text-sm font-medium capitalize transition-colors border-b-2 -mb-px ${
              tab === t
                ? 'border-indigo-500 text-indigo-600 dark:text-indigo-400'
                : 'border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
            }`}
          >
            {t === 'log' ? 'Log' : 'Weekly Report'}
          </button>
        ))}
      </div>

      {tab === 'log' && (
        <div className="space-y-3">
          {entries.length === 0 ? (
            <div className="card text-center py-10 text-gray-400">
              No distractions logged yet. Keep it that way — or log them honestly.
            </div>
          ) : (
            entries.map(entry => (
              <div key={entry.id} className="card flex items-start gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${TYPE_COLORS[entry.type]}`}>
                      {TYPES.find(t => t.value === entry.type)?.label ?? entry.type}
                    </span>
                    <span className="text-xs text-gray-400">{entry.date} · {formatMins(entry.estimated_minutes)}</span>
                    {entry.was_necessary === 1 && (
                      <span className="text-xs text-gray-400">· necessary</span>
                    )}
                    {entry.was_necessary === 0 && (
                      <span className="text-xs text-amber-500">· avoidable</span>
                    )}
                  </div>
                  <p className="text-sm text-gray-800 dark:text-gray-200 truncate">{entry.description}</p>
                  {entry.priority_displaced != null && (
                    <p className="text-xs text-gray-400 mt-0.5">
                      displaced priority #{entry.priority_displaced}
                    </p>
                  )}
                </div>
                <button
                  onClick={() => handleDelete(entry.id)}
                  className="text-gray-300 hover:text-red-400 text-lg shrink-0 mt-0.5"
                  aria-label="Delete"
                >
                  ×
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'report' && report && (
        <div className="space-y-4">
          <div className="card">
            <div className="flex items-baseline gap-4 mb-4">
              <div>
                <p className="text-3xl font-bold">{formatMins(report.total_minutes)}</p>
                <p className="text-xs text-gray-400">lost this week</p>
              </div>
              <div>
                <p className="text-3xl font-bold">{report.total_count}</p>
                <p className="text-xs text-gray-400">interruptions</p>
              </div>
              <div className="text-xs text-gray-400 ml-auto">
                {report.week_start} → {report.week_end}
              </div>
            </div>

            {report.by_type.length === 0 ? (
              <p className="text-sm text-gray-400 text-center py-4">No data this week.</p>
            ) : (
              <div className="space-y-3">
                {report.by_type.map((row, i) => (
                  <div key={row.type}>
                    <div className="flex items-center justify-between text-sm mb-1">
                      <span className="font-medium capitalize">{TYPES.find(t => t.value === row.type)?.label ?? row.type}</span>
                      <span className="text-gray-400 text-xs">{formatMins(row.total_minutes)} · {row.count}×</span>
                    </div>
                    <div className="h-2 rounded-full bg-gray-100 dark:bg-gray-700 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${(row.total_minutes / maxMinutes) * 100}%`,
                          backgroundColor: COLORS[i % COLORS.length],
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Add form modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="card w-full max-w-lg">
            <h2 className="text-lg font-bold mb-4">Log a Distraction</h2>

            {error && (
              <div className="mb-4 p-3 rounded-lg bg-red-50 dark:bg-[#321a1a] text-red-700 dark:text-red-300 text-sm">
                {error}
              </div>
            )}

            <form onSubmit={handleAdd} className="space-y-4">
              <div>
                <label className="label">Type</label>
                <select
                  className="input"
                  value={form.type}
                  onChange={e => setForm(prev => ({ ...prev, type: e.target.value as DistractionType }))}
                >
                  {TYPES.map(t => (
                    <option key={t.value} value={t.value}>{t.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="label">What happened?</label>
                <textarea
                  className="input resize-none"
                  rows={2}
                  placeholder="Describe the interruption briefly."
                  value={form.description}
                  onChange={e => setForm(prev => ({ ...prev, description: e.target.value }))}
                  autoFocus
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Minutes lost</label>
                  <input
                    className="input"
                    type="number"
                    min={1}
                    value={form.estimated_minutes}
                    onChange={e => setForm(prev => ({ ...prev, estimated_minutes: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="label">Was it necessary?</label>
                  <select
                    className="input"
                    value={form.was_necessary}
                    onChange={e => setForm(prev => ({ ...prev, was_necessary: e.target.value as FormState['was_necessary'] }))}
                  >
                    <option value="">Unknown</option>
                    <option value="yes">Yes</option>
                    <option value="no">No — avoidable</option>
                  </select>
                </div>
              </div>

              {priorities.length > 0 && (
                <div>
                  <label className="label">Priority displaced (optional)</label>
                  <select
                    className="input"
                    value={form.priority_displaced}
                    onChange={e => setForm(prev => ({ ...prev, priority_displaced: e.target.value }))}
                  >
                    <option value="">None</option>
                    {priorities.map(p => (
                      <option key={p.id} value={p.id}>{p.title}</option>
                    ))}
                  </select>
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button type="submit" disabled={saving} className="btn-primary">
                  {saving ? 'Saving…' : 'Log it'}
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
