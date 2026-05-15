import { useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'

type SharedProfile = { display_name: string; title: string; organization: string; role_summary: string }
type SharedNorthStar = { mission_sentence: string; top_priorities: string[]; theme_word: string | null }
type SharedPriority = { id: number; title: string; horizon: string; period_label: string; status: string; boss_verified: number; sort_order: number }
type SharedGoal = { id: number; category: string; title: string; description: string | null; target_date: string | null; status: string }
type SharedBook = { id: number; title: string; author: string; status: string; rating: number | null }
type SharedNonNeg = { title: string; category: string; time_block: string | null; recurrence: string }

type SharedData = {
  profile: SharedProfile | null
  north_star: SharedNorthStar | null
  priorities: SharedPriority[]
  goals: SharedGoal[]
  books: SharedBook[]
  non_negotiables: SharedNonNeg[]
}

const STATUS_BADGE: Record<string, string> = {
  on_track: 'bg-green-100 text-green-700',
  at_risk: 'bg-amber-100 text-amber-700',
  blocked: 'bg-red-100 text-red-700',
  complete: 'bg-gray-100 text-gray-600',
}

export default function Shared() {
  const { token } = useParams<{ token: string }>()
  const [data, setData] = useState<SharedData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!token) { setError('Invalid link'); setLoading(false); return }
    fetch(`/api/shared/${token}`)
      .then(async res => {
        if (!res.ok) {
          const body = await res.json().catch(() => ({ error: res.statusText })) as { error?: string }
          throw new Error(body.error ?? res.statusText)
        }
        return res.json() as Promise<SharedData>
      })
      .then(setData)
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false))
  }, [token])

  if (loading) return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center">
      <p className="text-gray-400">Loading…</p>
    </div>
  )

  if (error) return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center">
      <div className="text-center">
        <p className="text-2xl font-bold text-gray-700 dark:text-gray-300 mb-2">This link isn't available.</p>
        <p className="text-gray-400 text-sm">{error}</p>
      </div>
    </div>
  )

  if (!data) return null

  const { profile, north_star, priorities, goals, books, non_negotiables } = data
  const heading = north_star?.theme_word?.toUpperCase() || 'CLARITY'

  const quarterly = priorities.filter(p => p.horizon === 'quarterly')
  const activeGoals = goals.filter(g => g.status === 'active')
  const activeBooks = books.filter(b => b.status === 'reading')

  return (
    <div className="min-h-screen bg-gray-100 dark:bg-gray-950 py-8 px-4">
      <div className="max-w-3xl mx-auto">
        {/* Header */}
        <div className="mb-4 text-center">
          <p className="text-xs font-bold tracking-[0.3em] text-gray-400 uppercase">Meridian — Shared View</p>
          {profile && (
            <p className="text-sm text-gray-500 mt-1">
              {profile.display_name}{profile.title ? ` · ${profile.title}` : ''}{profile.organization ? ` @ ${profile.organization}` : ''}
            </p>
          )}
        </div>

        {/* North Star poster */}
        <div className="rounded-2xl bg-slate-900 text-white p-8 mb-6 shadow-2xl">
          <div className="mb-8">
            <p className="text-xs font-bold tracking-[0.3em] text-slate-400 uppercase mb-1">Meridian</p>
            <h1 className="text-4xl font-black tracking-tight">{heading}</h1>
          </div>

          {north_star?.mission_sentence && (
            <div className="mb-8">
              <p className="text-xs font-bold tracking-[0.25em] text-indigo-400 uppercase mb-3">My Mission</p>
              <p className="text-xl font-light italic leading-relaxed text-slate-100">
                "{north_star.mission_sentence}"
              </p>
            </div>
          )}

          {quarterly.length > 0 && (
            <>
              <div className="border-t border-slate-700 mb-8" />
              <div className="mb-8">
                <p className="text-xs font-bold tracking-[0.25em] text-indigo-400 uppercase mb-3">
                  This Quarter's Priorities
                </p>
                <ol className="space-y-2">
                  {quarterly.map((p, i) => (
                    <li key={p.id} className="flex items-start gap-3">
                      <span className="text-indigo-400 font-bold text-lg w-6 shrink-0">{i + 1}.</span>
                      <div className="flex-1">
                        <span className="text-lg text-slate-100 leading-snug">{p.title}</span>
                        {p.boss_verified === 1 && (
                          <span className="ml-2 text-xs text-indigo-300">✓ verified</span>
                        )}
                      </div>
                      <span className={`text-xs px-2 py-0.5 rounded font-medium self-start mt-1 ${STATUS_BADGE[p.status] ?? 'bg-gray-100 text-gray-600'}`}>
                        {p.status.replace('_', ' ')}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            </>
          )}

          {non_negotiables.length > 0 && (
            <>
              <div className="border-t border-slate-700 mb-8" />
              <div>
                <p className="text-xs font-bold tracking-[0.25em] text-indigo-400 uppercase mb-3">Non-Negotiables</p>
                <div className="flex flex-wrap gap-3">
                  {non_negotiables.map((nn, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <span className="text-slate-100 font-medium">{nn.title}</span>
                      {nn.time_block && <span className="text-slate-400 text-sm">{nn.time_block}</span>}
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Goals */}
        {activeGoals.length > 0 && (
          <div className="card mb-4">
            <h2 className="font-semibold text-sm text-gray-500 uppercase tracking-wide mb-3">Active Goals</h2>
            <div className="space-y-2">
              {activeGoals.map(g => (
                <div key={g.id} className="flex items-start gap-3">
                  <span className="text-xs px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400 capitalize shrink-0 mt-0.5">
                    {g.category}
                  </span>
                  <div>
                    <p className="text-sm font-medium">{g.title}</p>
                    {g.target_date && <p className="text-xs text-gray-400">Target: {g.target_date}</p>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Reading */}
        {activeBooks.length > 0 && (
          <div className="card mb-4">
            <h2 className="font-semibold text-sm text-gray-500 uppercase tracking-wide mb-3">Currently Reading</h2>
            <div className="space-y-1">
              {activeBooks.map(b => (
                <div key={b.id} className="text-sm">
                  <span className="font-medium">{b.title}</span>
                  <span className="text-gray-400"> by {b.author}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <p className="text-center text-xs text-gray-400 mt-6">Powered by Meridian · Read-only view</p>
      </div>
    </div>
  )
}
