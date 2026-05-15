import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api/client.js'
import { useAuth } from '../store/auth.js'

export default function Setup() {
  const auth = useAuth()
  const navigate = useNavigate()
  const [step, setStep] = useState<1 | 2>(1)
  const [passphrase, setPassphrase] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  // Step 2 fields
  const [displayName, setDisplayName] = useState('')
  const [title, setTitle] = useState('')
  const [organization, setOrganization] = useState('')
  const [roleSummary, setRoleSummary] = useState('')

  async function handleStep1(e: FormEvent) {
    e.preventDefault()
    setError('')
    if (passphrase.length < 8) {
      setError('Passphrase must be at least 8 characters.')
      return
    }
    if (passphrase !== confirm) {
      setError('Passphrases do not match.')
      return
    }
    setLoading(true)
    try {
      const { token } = await api.auth.setup(passphrase)
      auth.login(token)
      setStep(2)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Setup failed.')
    } finally {
      setLoading(false)
    }
  }

  async function handleStep2(e: FormEvent) {
    e.preventDefault()
    setLoading(true)
    try {
      await api.profile.update({
        display_name: displayName,
        title,
        organization,
        role_summary: roleSummary,
      })
    } catch {
      // Profile router not yet mounted in Phase 0 — continue anyway
    } finally {
      setLoading(false)
      navigate('/checkin', { replace: true })
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-[#181b22]">
      <div className="card w-full max-w-md">
        <p className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-1">
          Step {step} of 2
        </p>

        {step === 1 && (
          <>
            <h1 className="text-2xl font-bold mb-1">Set your passphrase</h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
              This protects your Meridian data. You will need it every time you open the app.
            </p>
            <form onSubmit={handleStep1} className="space-y-4">
              <div>
                <label className="label" htmlFor="passphrase">Passphrase</label>
                <input
                  id="passphrase"
                  type="password"
                  className="input"
                  value={passphrase}
                  onChange={(e) => setPassphrase(e.target.value)}
                  autoFocus
                  minLength={8}
                  required
                />
              </div>
              <div>
                <label className="label" htmlFor="confirm">Confirm passphrase</label>
                <input
                  id="confirm"
                  type="password"
                  className="input"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  required
                />
              </div>
              {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
              <button type="submit" className="btn-primary w-full" disabled={loading}>
                {loading ? 'Setting up…' : 'Next →'}
              </button>
            </form>
          </>
        )}

        {step === 2 && (
          <>
            <h1 className="text-2xl font-bold mb-1">Tell us about your role</h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
              This helps Meridian personalize your North Star and AI features.
            </p>
            <form onSubmit={handleStep2} className="space-y-4">
              <div>
                <label className="label" htmlFor="displayName">Your name</label>
                <input
                  id="displayName"
                  type="text"
                  className="input"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  autoFocus
                  placeholder="Dan Ford"
                />
              </div>
              <div>
                <label className="label" htmlFor="title">Title</label>
                <input
                  id="title"
                  type="text"
                  className="input"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Deputy CISO"
                />
              </div>
              <div>
                <label className="label" htmlFor="organization">Organization</label>
                <input
                  id="organization"
                  type="text"
                  className="input"
                  value={organization}
                  onChange={(e) => setOrganization(e.target.value)}
                  placeholder="Carnegie Mellon University"
                />
              </div>
              <div>
                <label className="label" htmlFor="roleSummary">Role summary</label>
                <textarea
                  id="roleSummary"
                  className="input min-h-[80px] resize-y"
                  value={roleSummary}
                  onChange={(e) => setRoleSummary(e.target.value)}
                  placeholder="2–3 sentences about your role and what you're responsible for."
                />
              </div>
              <button type="submit" className="btn-primary w-full" disabled={loading}>
                {loading ? 'Finishing…' : 'Finish Setup →'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  )
}
