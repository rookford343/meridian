import { useState, useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { api, ApiError } from '../api/client.js'
import type { NorthStar, NonNegotiable } from '../api/client.js'

type EditState = {
  mission_sentence: string
  top_priorities: string[]
  theme_word: string
}

export default function NorthStar() {
  const [northStar, setNorthStar] = useState<NorthStar | null>(null)
  const [nonNeg, setNonNeg] = useState<NonNegotiable[]>([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [edit, setEdit] = useState<EditState>({ mission_sentence: '', top_priorities: ['', '', ''], theme_word: '' })
  const printRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    Promise.all([api.northStar.get(), api.nonNegotiables.list()])
      .then(([ns, nn]) => {
        setNorthStar(ns)
        setNonNeg(nn)
      })
      .catch((e: ApiError) => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  function startEdit() {
    if (!northStar) return
    const prios = [...northStar.top_priorities]
    while (prios.length < 3) prios.push('')
    setEdit({
      mission_sentence: northStar.mission_sentence,
      top_priorities: prios,
      theme_word: northStar.theme_word ?? '',
    })
    setEditing(true)
  }

  async function generateMission() {
    setGenerating(true)
    setError(null)
    try {
      const result = await api.claude.generateMission()
      setEdit(prev => ({ ...prev, mission_sentence: result.mission_sentence }))
    } catch (e) {
      setError((e as ApiError).status === 402
        ? 'Add a Claude API key in Settings to generate your mission.'
        : (e as ApiError).message)
    } finally {
      setGenerating(false)
    }
  }

  async function saveEdit() {
    setSaving(true)
    setError(null)
    try {
      const updated = await api.northStar.update({
        mission_sentence: edit.mission_sentence,
        top_priorities: edit.top_priorities.filter(p => p.trim()),
        theme_word: edit.theme_word.trim() || null,
      })
      setNorthStar(updated)
      setEditing(false)
    } catch (e) {
      setError((e as ApiError).message)
    } finally {
      setSaving(false)
    }
  }

  function setPriority(i: number, val: string) {
    setEdit(prev => {
      const p = [...prev.top_priorities]
      p[i] = val
      return { ...prev, top_priorities: p }
    })
  }

  function addPriority() {
    setEdit(prev => ({ ...prev, top_priorities: [...prev.top_priorities, ''] }))
  }

  function removePriority(i: number) {
    setEdit(prev => {
      const p = prev.top_priorities.filter((_, idx) => idx !== i)
      return { ...prev, top_priorities: p.length ? p : [''] }
    })
  }

  if (loading) return <div className="card max-w-2xl text-gray-500">Loading…</div>

  const heading = northStar?.theme_word?.toUpperCase() || 'CLARITY'
  const hasMission = northStar?.mission_sentence?.trim()
  const hasPriorities = northStar && northStar.top_priorities.length > 0
  const hasNonNeg = nonNeg.length > 0

  return (
    <div className="max-w-3xl">
      {error && (
        <div className="mb-4 p-3 rounded-lg bg-red-50 dark:bg-[#321a1a] text-red-700 dark:text-red-300 text-sm">
          {error}
        </div>
      )}

      {/* The Poster */}
      <div
        ref={printRef}
        className="print-poster rounded-2xl bg-slate-900 text-white p-8 mb-6 shadow-2xl"
      >
        {/* Header */}
        <div className="mb-8">
          <p className="text-xs font-bold tracking-[0.3em] text-slate-400 uppercase mb-1">Meridian</p>
          <h1 className="text-4xl font-black tracking-tight text-white">{heading}</h1>
        </div>

        {/* Mission */}
        <div className="mb-8">
          <p className="text-xs font-bold tracking-[0.25em] text-indigo-400 uppercase mb-3">My Mission</p>
          {hasMission ? (
            <p className="text-xl font-light italic leading-relaxed text-slate-100">
              "{northStar!.mission_sentence}"
            </p>
          ) : (
            <p className="text-lg text-slate-500 italic">
              No mission set yet.{' '}
              <button onClick={startEdit} className="underline text-indigo-400 hover:text-indigo-300">
                Add your mission →
              </button>
            </p>
          )}
        </div>

        <div className="border-t border-slate-700 mb-8" />

        {/* Priorities */}
        <div className="mb-8">
          <p className="text-xs font-bold tracking-[0.25em] text-indigo-400 uppercase mb-3">
            This Quarter's Priorities
          </p>
          {hasPriorities ? (
            <ol className="space-y-2">
              {northStar!.top_priorities.map((p, i) => (
                <li key={i} className="flex items-start gap-3">
                  <span className="text-indigo-400 font-bold text-lg w-6 shrink-0">{i + 1}.</span>
                  <span className="text-lg text-slate-100 leading-snug">{p}</span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-slate-500 italic">
              No priorities set.{' '}
              <button onClick={startEdit} className="underline text-indigo-400 hover:text-indigo-300">
                Add priorities →
              </button>
            </p>
          )}
        </div>

        <div className="border-t border-slate-700 mb-8" />

        {/* Non-Negotiables */}
        <div>
          <p className="text-xs font-bold tracking-[0.25em] text-indigo-400 uppercase mb-3">Non-Negotiables</p>
          {hasNonNeg ? (
            <div className="flex flex-wrap gap-3">
              {nonNeg.map(nn => (
                <div key={nn.id} className="flex items-center gap-2">
                  <span className="text-slate-100 font-medium">{nn.title}</span>
                  {nn.time_block && (
                    <span className="text-slate-400 text-sm">{nn.time_block}</span>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-slate-500 italic">
              No non-negotiables set.{' '}
              <Link to="/non-negotiables" className="underline text-indigo-400 hover:text-indigo-300">
                Add them →
              </Link>
            </p>
          )}
        </div>
      </div>

      {/* Action bar */}
      <div className="no-print flex gap-3 flex-wrap">
        <button onClick={startEdit} className="btn-secondary">
          Edit
        </button>
        <Link to="/non-negotiables" className="btn-secondary">
          Manage Non-Negotiables
        </Link>
        <button
          onClick={() => window.print()}
          className="btn-ghost"
        >
          Print / PDF
        </button>
      </div>

      {/* Edit overlay */}
      {editing && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="card w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-bold mb-6">Edit North Star</h2>

            <div className="space-y-6">
              <div>
                <label className="label">Theme Word (optional)</label>
                <input
                  className="input"
                  placeholder="e.g. CLARITY, FOCUS, BUILD"
                  value={edit.theme_word}
                  onChange={e => setEdit(prev => ({ ...prev, theme_word: e.target.value }))}
                />
                <p className="text-xs text-gray-400 mt-1">Displayed at the top of your poster. Defaults to "CLARITY".</p>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="label !mb-0">My Mission</label>
                  <button
                    type="button"
                    onClick={generateMission}
                    disabled={generating}
                    className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline disabled:opacity-50"
                  >
                    {generating ? 'Generating…' : '✦ Generate with Claude'}
                  </button>
                </div>
                <textarea
                  className="input resize-none"
                  rows={3}
                  placeholder="I protect CMU's mission by building a security team that multiplies its own capability."
                  value={edit.mission_sentence}
                  onChange={e => setEdit(prev => ({ ...prev, mission_sentence: e.target.value }))}
                />
              </div>

              <div>
                <label className="label">This Quarter's Priorities</label>
                <div className="space-y-2">
                  {edit.top_priorities.map((p, i) => (
                    <div key={i} className="flex gap-2 items-center">
                      <span className="text-gray-400 font-bold w-5 text-sm">{i + 1}.</span>
                      <input
                        className="input flex-1"
                        placeholder={`Priority ${i + 1}`}
                        value={p}
                        onChange={e => setPriority(i, e.target.value)}
                      />
                      {edit.top_priorities.length > 1 && (
                        <button
                          onClick={() => removePriority(i)}
                          className="text-gray-400 hover:text-red-500 text-lg px-1"
                          aria-label="Remove"
                        >
                          ×
                        </button>
                      )}
                    </div>
                  ))}
                </div>
                {edit.top_priorities.length < 7 && (
                  <button onClick={addPriority} className="btn-ghost mt-2 text-sm">
                    + Add priority
                  </button>
                )}
              </div>
            </div>

            {error && (
              <p className="mt-4 text-sm text-red-600 dark:text-red-400">{error}</p>
            )}

            <div className="flex gap-3 mt-6">
              <button onClick={saveEdit} disabled={saving} className="btn-primary">
                {saving ? 'Saving…' : 'Save'}
              </button>
              <button
                onClick={() => { setEditing(false); setError(null) }}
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
