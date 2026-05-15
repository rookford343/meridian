import { useState, useEffect } from 'react'
import { api, ApiError } from '../api/client.js'
import type { Profile } from '../api/client.js'

function PassphraseSection() {
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    if (next.length < 8) { setError('New passphrase must be at least 8 characters.'); return }
    if (next !== confirm) { setError('New passphrases do not match.'); return }
    setSaving(true)
    try {
      await api.auth.changePassphrase(current, next)
      setCurrent(''); setNext(''); setConfirm('')
      setSuccess(true)
      setTimeout(() => setSuccess(false), 4000)
    } catch (e) {
      setError((e as ApiError).message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="card space-y-4 mt-4">
      <div>
        <h2 className="font-semibold text-base">Security</h2>
        <p className="text-sm text-gray-500 mt-0.5">Change the passphrase used to access Meridian.</p>
      </div>
      <form onSubmit={handleSave} className="space-y-3">
        <div>
          <label className="label">Current passphrase</label>
          <input className="input" type="password" value={current} onChange={e => setCurrent(e.target.value)} required autoComplete="current-password" />
        </div>
        <div>
          <label className="label">New passphrase</label>
          <input className="input" type="password" value={next} onChange={e => setNext(e.target.value)} minLength={8} required autoComplete="new-password" />
        </div>
        <div>
          <label className="label">Confirm new passphrase</label>
          <input className="input" type="password" value={confirm} onChange={e => setConfirm(e.target.value)} required autoComplete="new-password" />
        </div>
        {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
        {success && <p className="text-sm text-green-600 dark:text-green-400">Passphrase updated.</p>}
        <button type="submit" disabled={saving || !current || !next || !confirm} className="btn-primary">
          {saving ? 'Updating…' : 'Update Passphrase'}
        </button>
      </form>
    </div>
  )
}

function ApiKeySection() {
  const [configured, setConfigured] = useState<boolean | null>(null)
  const [apiKey, setApiKey] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  useEffect(() => {
    api.settings.getApiKeyStatus().then(r => setConfigured(r.configured)).catch(() => setConfigured(false))
  }, [])

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!apiKey.trim()) return
    setSaving(true)
    setError(null)
    setSuccess(false)
    try {
      await api.settings.saveApiKey(apiKey.trim())
      setConfigured(true)
      setApiKey('')
      setSuccess(true)
      setTimeout(() => setSuccess(false), 4000)
    } catch (e) {
      setError((e as ApiError).message)
    } finally {
      setSaving(false)
    }
  }

  async function handleRemove() {
    await api.settings.deleteApiKey()
    setConfigured(false)
  }

  return (
    <div className="card space-y-4">
      <div>
        <h2 className="font-semibold text-base">Claude AI</h2>
        <p className="text-sm text-gray-500 mt-0.5">
          Enables mission generation, morning brief, and book recommendations.
          Your key is encrypted at rest (AES-GCM). It never appears in the team view.
        </p>
      </div>

      {configured === null ? (
        <p className="text-sm text-gray-400">Checking…</p>
      ) : configured ? (
        <div className="flex items-center gap-4">
          <span className="badge-green">API Key Configured</span>
          <button onClick={handleRemove} className="text-sm text-red-500 hover:text-red-700">Remove</button>
        </div>
      ) : (
        <form onSubmit={handleSave} className="space-y-3">
          <div>
            <label className="label">Anthropic API Key</label>
            <input
              className="input font-mono text-sm"
              type="password"
              placeholder="sk-ant-..."
              value={apiKey}
              onChange={e => setApiKey(e.target.value)}
              autoComplete="off"
            />
          </div>
          {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
          {success && <p className="text-sm text-green-600 dark:text-green-400">Key saved and verified.</p>}
          <div className="flex items-center gap-3">
            <button type="submit" disabled={saving || !apiKey.trim()} className="btn-primary">
              {saving ? 'Validating…' : 'Save Key'}
            </button>
            <p className="text-xs text-gray-400">We validate the key with a test call before saving.</p>
          </div>
        </form>
      )}
    </div>
  )
}

export default function Settings() {
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [form, setForm] = useState({
    display_name: '',
    title: '',
    organization: '',
    role_summary: '',
    boss_name: '',
    boss_title: '',
    team_size: '',
  })

  useEffect(() => {
    api.profile.get()
      .then(p => {
        setProfile(p)
        setForm({
          display_name: p.display_name,
          title: p.title,
          organization: p.organization,
          role_summary: p.role_summary,
          boss_name: p.boss_name ?? '',
          boss_title: p.boss_title ?? '',
          team_size: p.team_size?.toString() ?? '',
        })
      })
      .catch((e: ApiError) => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setSaved(false)
    setError(null)
    try {
      const updated = await api.profile.update({
        display_name: form.display_name,
        title: form.title,
        organization: form.organization,
        role_summary: form.role_summary,
        boss_name: form.boss_name || null,
        boss_title: form.boss_title || null,
        team_size: form.team_size ? Number(form.team_size) : null,
      })
      setProfile(updated)
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    } catch (e) {
      setError((e as ApiError).message)
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <div className="card max-w-2xl text-gray-500">Loading…</div>

  return (
    <div className="max-w-2xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-sm text-gray-500 mt-0.5">Your profile information appears in generated content and the team view.</p>
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-lg bg-red-50 dark:bg-[#321a1a] text-red-700 dark:text-red-300 text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleSave}>
        <div className="card space-y-5">
          <h2 className="font-semibold text-base">Profile</h2>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Your Name</label>
              <input
                className="input"
                placeholder="Alex Johnson"
                value={form.display_name}
                onChange={e => setForm(prev => ({ ...prev, display_name: e.target.value }))}
              />
            </div>
            <div>
              <label className="label">Title</label>
              <input
                className="input"
                placeholder="Director of IT Security"
                value={form.title}
                onChange={e => setForm(prev => ({ ...prev, title: e.target.value }))}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Organization</label>
              <input
                className="input"
                placeholder="Acme Corp"
                value={form.organization}
                onChange={e => setForm(prev => ({ ...prev, organization: e.target.value }))}
              />
            </div>
            <div>
              <label className="label">Team Size</label>
              <input
                className="input"
                type="number"
                min={0}
                placeholder="8"
                value={form.team_size}
                onChange={e => setForm(prev => ({ ...prev, team_size: e.target.value }))}
              />
            </div>
          </div>

          <div>
            <label className="label">Role Summary</label>
            <textarea
              className="input resize-none"
              rows={3}
              placeholder="What you're responsible for and how you lead."
              value={form.role_summary}
              onChange={e => setForm(prev => ({ ...prev, role_summary: e.target.value }))}
            />
          </div>

          <div className="border-t border-gray-100 dark:border-gray-800 pt-5">
            <h3 className="text-sm font-semibold text-gray-600 dark:text-gray-400 mb-4">Your Manager (optional)</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Manager Name</label>
                <input
                  className="input"
                  placeholder="Sarah Johnson"
                  value={form.boss_name}
                  onChange={e => setForm(prev => ({ ...prev, boss_name: e.target.value }))}
                />
              </div>
              <div>
                <label className="label">Manager Title</label>
                <input
                  className="input"
                  placeholder="VP of Engineering"
                  value={form.boss_title}
                  onChange={e => setForm(prev => ({ ...prev, boss_title: e.target.value }))}
                />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4 pt-2">
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving…' : 'Save Profile'}
            </button>
            {saved && (
              <span className="text-sm text-green-600 dark:text-green-400">Saved.</span>
            )}
          </div>
        </div>
      </form>

      <ApiKeySection />
      {import.meta.env.VITE_DEMO_MODE !== 'true' && <PassphraseSection />}

      {profile && (
        <div className="mt-4 text-xs text-gray-400">
          Profile created {new Date(profile.created_at).toLocaleDateString()}.
          Last updated {new Date(profile.updated_at).toLocaleDateString()}.
        </div>
      )}
    </div>
  )
}
