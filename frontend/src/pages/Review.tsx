import { useState, useEffect } from 'react'
import { api, ApiError } from '../api/client.js'
import type { ReviewPeriod } from '../api/client.js'

export default function Review() {
  const [periods, setPeriods] = useState<ReviewPeriod[]>([])
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState<ReviewPeriod | null>(null)
  const [generating, setGenerating] = useState(false)
  const [showCreate, setShowCreate] = useState(false)
  const [form, setForm] = useState({ label: '', start_date: '', end_date: '' })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api.reviewPeriods.list()
      .then(p => {
        setPeriods(p)
        if (p.length > 0) setSelected(p[0])
      })
      .catch((e: ApiError) => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    if (!form.label.trim() || !form.start_date || !form.end_date) {
      setError('All fields are required')
      return
    }
    setSaving(true)
    setError(null)
    try {
      const created = await api.reviewPeriods.create(form)
      setPeriods(prev => [created, ...prev])
      setSelected(created)
      setShowCreate(false)
      setForm({ label: '', start_date: '', end_date: '' })
    } catch (e) {
      setError((e as ApiError).message)
    } finally {
      setSaving(false)
    }
  }

  async function handleGenerate() {
    if (!selected) return
    setGenerating(true)
    setError(null)
    try {
      const updated = await api.reviewPeriods.generate(selected.id)
      setPeriods(prev => prev.map(p => p.id === updated.id ? updated : p))
      setSelected(updated)
    } catch (e) {
      const ae = e as ApiError
      setError(ae.status === 402
        ? 'Add a Claude API key in Settings to generate a review.'
        : ae.message)
    } finally {
      setGenerating(false)
    }
  }

  async function handleDelete(id: number) {
    await api.reviewPeriods.delete(id)
    const remaining = periods.filter(p => p.id !== id)
    setPeriods(remaining)
    setSelected(remaining[0] ?? null)
  }

  function exportMarkdown() {
    if (!selected?.generated_narrative) return
    const blob = new Blob([`# ${selected.label} — Quarterly Review\n\n${selected.generated_narrative}`], { type: 'text/markdown' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${selected.label.replace(/\s+/g, '-').toLowerCase()}-review.md`
    a.click()
    URL.revokeObjectURL(url)
  }

  if (loading) return <div className="card max-w-3xl text-gray-500">Loading…</div>

  return (
    <div className="max-w-3xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Quarterly Review</h1>
          <p className="text-sm text-gray-500 mt-0.5">Claude synthesizes your quarter into a review-ready narrative.</p>
        </div>
        <button onClick={() => { setShowCreate(true); setError(null) }} className="btn-primary">+ New Period</button>
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-lg bg-red-50 dark:bg-[#321a1a] text-red-700 dark:text-red-300 text-sm">
          {error}
        </div>
      )}

      {periods.length === 0 && !showCreate ? (
        <div className="card text-center py-10 text-gray-400">
          No review periods yet. Create one to generate your first quarterly review.
        </div>
      ) : (
        <div className="flex gap-6">
          {/* Period list */}
          <div className="w-48 shrink-0 space-y-2">
            {periods.map(p => (
              <button
                key={p.id}
                onClick={() => setSelected(p)}
                className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                  selected?.id === p.id
                    ? 'bg-indigo-50 dark:bg-indigo-900/20 text-indigo-700 dark:text-indigo-300 font-medium'
                    : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'
                }`}
              >
                <p className="font-medium truncate">{p.label}</p>
                <p className="text-xs text-gray-400 mt-0.5">{p.start_date.slice(0, 7)}</p>
                {p.generated_at && (
                  <p className="text-xs text-green-500 mt-0.5">✓ generated</p>
                )}
              </button>
            ))}
          </div>

          {/* Content area */}
          {selected && (
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-4 mb-4">
                <div>
                  <h2 className="text-xl font-bold">{selected.label}</h2>
                  <p className="text-xs text-gray-400">{selected.start_date} → {selected.end_date}</p>
                </div>
                <div className="flex gap-2 shrink-0">
                  {selected.generated_narrative && (
                    <button onClick={exportMarkdown} className="btn-ghost text-sm">Export .md</button>
                  )}
                  <button
                    onClick={handleGenerate}
                    disabled={generating}
                    className="btn-primary text-sm"
                  >
                    {generating ? 'Generating…' : selected.generated_narrative ? '↻ Regenerate' : '✦ Generate Review'}
                  </button>
                  <button
                    onClick={() => handleDelete(selected.id)}
                    className="text-gray-400 hover:text-red-500 text-sm"
                  >
                    Delete
                  </button>
                </div>
              </div>

              {generating && !selected.generated_narrative && (
                <div className="card py-12 text-center">
                  <p className="text-gray-400 animate-pulse">Synthesizing your quarter…</p>
                  <p className="text-xs text-gray-300 mt-2">This pulls priorities, goals, delegation outcomes, distractions, and books since {selected.start_date}.</p>
                </div>
              )}

              {selected.generated_narrative ? (
                <div className="card">
                  {selected.generated_at && (
                    <p className="text-xs text-gray-400 mb-4">
                      Generated {new Date(selected.generated_at).toLocaleDateString()}
                    </p>
                  )}
                  <div className="prose dark:prose-invert max-w-none text-sm leading-relaxed whitespace-pre-wrap">
                    {selected.generated_narrative}
                  </div>
                </div>
              ) : !generating && (
                <div className="card py-12 text-center text-gray-400">
                  <p>No narrative yet.</p>
                  <p className="text-xs mt-1">Click "Generate Review" to synthesize this period with Claude.</p>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {showCreate && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="card w-full max-w-md">
            <h2 className="text-lg font-bold mb-4">New Review Period</h2>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="label">Label</label>
                <input
                  className="input"
                  placeholder="Q2 2026"
                  value={form.label}
                  onChange={e => setForm(p => ({ ...p, label: e.target.value }))}
                  autoFocus
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Start date</label>
                  <input
                    className="input"
                    type="date"
                    value={form.start_date}
                    onChange={e => setForm(p => ({ ...p, start_date: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="label">End date</label>
                  <input
                    className="input"
                    type="date"
                    value={form.end_date}
                    onChange={e => setForm(p => ({ ...p, end_date: e.target.value }))}
                  />
                </div>
              </div>
              {error && (
                <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
              )}
              <div className="flex gap-3">
                <button type="submit" disabled={saving} className="btn-primary">
                  {saving ? 'Creating…' : 'Create'}
                </button>
                <button type="button" onClick={() => { setShowCreate(false); setError(null) }} className="btn-secondary">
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
