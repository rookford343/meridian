import { useState, useEffect } from 'react'
import { api, ApiError } from '../api/client.js'
import type { TodayInsight, Insight } from '../api/client.js'

const BOOKS = [
  { slug: 'radical-candor', title: 'Radical Candor' },
  { slug: 'multipliers', title: 'Multipliers' },
  { slug: 'leading-from-the-middle', title: 'Leading from the Middle' },
  { slug: 'make-your-bed', title: 'Make Your Bed' },
]

export default function Insights() {
  const [today, setToday] = useState<TodayInsight | null>(null)
  const [allInsights, setAllInsights] = useState<Insight[]>([])
  const [activeBook, setActiveBook] = useState<string | null>(null)
  const [loadingToday, setLoadingToday] = useState(true)
  const [loadingAll, setLoadingAll] = useState(true)
  const [response, setResponse] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    api.insights.today()
      .then(t => {
        setToday(t)
        setResponse(t.user_response ?? '')
      })
      .catch((e: ApiError) => setError(e.message))
      .finally(() => setLoadingToday(false))

    api.insights.list()
      .then(setAllInsights)
      .catch(() => {/* non-critical */})
      .finally(() => setLoadingAll(false))
  }, [])

  async function handleRespond() {
    if (!response.trim()) return
    setSaving(true)
    try {
      await api.insights.respond(response.trim())
      if (today) setToday({ ...today, user_response: response.trim() })
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    } catch (e) {
      setError((e as ApiError).message)
    } finally {
      setSaving(false)
    }
  }

  async function handleDismiss() {
    try {
      await api.insights.dismiss()
      if (today) setToday({ ...today, dismissed: true })
    } catch (e) {
      setError((e as ApiError).message)
    }
  }

  const displayInsights = activeBook
    ? allInsights.filter(i => i.book_slug === activeBook)
    : allInsights

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold mb-6">Leadership Insights</h1>

      {error && (
        <div className="mb-4 p-3 rounded-lg bg-red-50 dark:bg-[#321a1a] text-red-700 dark:text-red-300 text-sm">
          {error}
        </div>
      )}

      {/* Today's insight card */}
      {loadingToday ? (
        <div className="card mb-8 text-gray-500">Loading today's insight…</div>
      ) : today ? (
        <div className={`card mb-8 border-l-4 border-indigo-500 ${today.dismissed ? 'opacity-60' : ''}`}>
          <div className="flex items-start justify-between gap-4 mb-4">
            <div>
              <p className="text-xs font-bold tracking-widest text-indigo-500 uppercase mb-1">Today's Insight</p>
              <p className="text-xs text-gray-400">{today.book_title}</p>
            </div>
            {!today.dismissed && (
              <button onClick={handleDismiss} className="text-xs text-gray-400 hover:text-gray-600 shrink-0">
                Dismiss
              </button>
            )}
          </div>

          <h2 className="text-lg font-bold mb-3">{today.concept_name}</h2>
          <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4">{today.body}</p>

          <div className="bg-indigo-50 dark:bg-[#1e2440] rounded-lg p-4 mb-4">
            <p className="text-sm font-medium text-indigo-700 dark:text-indigo-300 italic">
              "{today.prompt_question}"
            </p>
          </div>

          <div className="space-y-2">
            <textarea
              className="input resize-none"
              rows={3}
              placeholder="Write your reflection here…"
              value={response}
              onChange={e => setResponse(e.target.value)}
              disabled={today.dismissed}
            />
            <div className="flex items-center gap-3">
              <button
                onClick={handleRespond}
                disabled={saving || !response.trim() || today.dismissed}
                className="btn-primary"
              >
                {saving ? 'Saving…' : today.user_response ? 'Update Reflection' : 'Save Reflection'}
              </button>
              {saved && <span className="text-sm text-green-600 dark:text-green-400">Saved.</span>}
            </div>
          </div>

          {today.dismissed && (
            <p className="text-xs text-gray-400 mt-3 italic">Dismissed — check back tomorrow for a new insight.</p>
          )}
        </div>
      ) : null}

      {/* Library by book */}
      <div className="mb-4">
        <h2 className="text-base font-semibold mb-3">Insight Library</h2>
        <div className="flex flex-wrap gap-2 mb-4">
          <button
            onClick={() => setActiveBook(null)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              activeBook === null
                ? 'bg-indigo-600 text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-[#272b38] dark:text-gray-300'
            }`}
          >
            All
          </button>
          {BOOKS.map(b => (
            <button
              key={b.slug}
              onClick={() => setActiveBook(activeBook === b.slug ? null : b.slug)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                activeBook === b.slug
                  ? 'bg-indigo-600 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-[#272b38] dark:text-gray-300'
              }`}
            >
              {b.title}
            </button>
          ))}
        </div>
      </div>

      {loadingAll ? (
        <div className="text-gray-500 text-sm">Loading library…</div>
      ) : (
        <div className="space-y-3">
          {displayInsights.map(insight => (
            <details key={insight.id} className="card group">
              <summary className="cursor-pointer list-none flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs text-gray-400 mb-1">{insight.book_title}</p>
                  <p className="font-medium group-open:text-indigo-600 dark:group-open:text-indigo-400 transition-colors">
                    {insight.concept_name}
                  </p>
                </div>
                <span className="text-gray-400 text-sm shrink-0 mt-0.5 group-open:rotate-180 transition-transform">▾</span>
              </summary>
              <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-800">
                <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-3 text-sm">{insight.body}</p>
                <p className="text-sm text-indigo-600 dark:text-indigo-400 italic">"{insight.prompt_question}"</p>
                {insight.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-3">
                    {insight.tags.map(tag => (
                      <span key={tag} className="text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-500 dark:bg-[#2c3040] dark:text-gray-400">
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </details>
          ))}
        </div>
      )}
    </div>
  )
}
