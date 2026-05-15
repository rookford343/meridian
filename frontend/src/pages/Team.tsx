import { useState, useEffect } from 'react'
import { api, ApiError } from '../api/client.js'
import type { ShareToken } from '../api/client.js'

export default function Team() {
  const [tokens, setTokens] = useState<ShareToken[]>([])
  const [loading, setLoading] = useState(true)
  const [label, setLabel] = useState('')
  const [creating, setCreating] = useState(false)
  const [newToken, setNewToken] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api.team.listTokens()
      .then(setTokens)
      .catch((e: ApiError) => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    if (!label.trim()) return
    setCreating(true)
    setError(null)
    setNewToken(null)
    try {
      const result = await api.team.createToken({ label: label.trim() })
      setTokens(prev => [result, ...prev])
      setNewToken(result.token)
      setLabel('')
    } catch (e) {
      setError((e as ApiError).message)
    } finally {
      setCreating(false)
    }
  }

  async function handleDelete(id: number) {
    await api.team.deleteToken(id)
    setTokens(prev => prev.filter(t => t.id !== id))
    setNewToken(null)
  }

  const sharedUrl = (token: string) => `${window.location.origin}/shared/${token}`

  if (loading) return <div className="card max-w-2xl text-gray-500">Loading…</div>

  return (
    <div className="max-w-2xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Team Sharing</h1>
        <p className="text-sm text-gray-500 mt-0.5">
          Share a read-only view of your North Star, priorities, and goals. Confidential items are never included.
        </p>
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-lg bg-red-50 dark:bg-[#321a1a] text-red-700 dark:text-red-300 text-sm">
          {error}
        </div>
      )}

      {newToken && (
        <div className="mb-4 p-4 rounded-lg bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800">
          <p className="text-sm font-semibold text-green-800 dark:text-green-300 mb-2">
            Share link created — copy it now. It won't be shown again.
          </p>
          <div className="flex items-center gap-2">
            <input
              readOnly
              className="input flex-1 font-mono text-xs"
              value={sharedUrl(newToken)}
              onFocus={e => e.target.select()}
            />
            <button
              onClick={() => navigator.clipboard.writeText(sharedUrl(newToken))}
              className="btn-secondary text-sm shrink-0"
            >
              Copy
            </button>
          </div>
        </div>
      )}

      <form onSubmit={handleCreate} className="card mb-6">
        <h2 className="font-semibold mb-4">Create Share Link</h2>
        <div className="flex gap-3">
          <input
            className="input flex-1"
            placeholder={'Label (e.g. "My Team", "1:1 with Sarah")'}
            value={label}
            onChange={e => setLabel(e.target.value)}
          />
          <button type="submit" disabled={creating || !label.trim()} className="btn-primary shrink-0">
            {creating ? 'Creating…' : 'Create'}
          </button>
        </div>
      </form>

      {tokens.length === 0 ? (
        <div className="card text-center py-10 text-gray-400">
          No share links yet. Create one to share your North Star with your team.
        </div>
      ) : (
        <div className="space-y-3">
          {tokens.map(token => (
            <div key={token.id} className="card flex items-center gap-4">
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm">{token.label}</p>
                <p className="text-xs text-gray-400 mt-0.5">
                  Created {new Date(token.created_at).toLocaleDateString()}
                  {token.last_accessed_at && (
                    <> · Last accessed {new Date(token.last_accessed_at).toLocaleDateString()}</>
                  )}
                  {token.expires_at && (
                    <> · Expires {new Date(token.expires_at).toLocaleDateString()}</>
                  )}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                  token.is_active
                    ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300'
                    : 'bg-gray-100 text-gray-500'
                }`}>
                  {token.is_active ? 'Active' : 'Inactive'}
                </span>
                <button
                  onClick={() => handleDelete(token.id)}
                  className="text-gray-400 hover:text-red-500 text-sm"
                >
                  Revoke
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="mt-6 p-4 rounded-lg bg-gray-50 dark:bg-gray-800/50 text-sm text-gray-500 space-y-1">
        <p className="font-medium text-gray-700 dark:text-gray-300">What's visible to your team</p>
        <p>North Star (mission, priorities, non-negotiables) · Active goals · Books · Your name and title</p>
        <p className="mt-2 text-xs">Confidential items, your role summary, boss details, and all personal data are excluded.</p>
      </div>
    </div>
  )
}
