import { useState, type FormEvent } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { api, ApiError } from '../api/client.js'
import { useAuth } from '../store/auth.js'

export default function Login() {
  const auth = useAuth()
  const navigate = useNavigate()
  const [passphrase, setPassphrase] = useState('')
  const [error, setError] = useState('')
  const [showSetupLink, setShowSetupLink] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const { token } = await api.auth.login(passphrase)
      auth.login(token)
      navigate('/', { replace: true })
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 404) {
          setShowSetupLink(true)
          setError('Meridian has not been set up yet.')
        } else {
          setError(err.message)
        }
      } else {
        setError('Unable to connect to Meridian backend.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-[#181b22]">
      <div className="card w-full max-w-sm">
        <h1 className="text-3xl font-bold text-center mb-1">Meridian</h1>
        <p className="text-center text-gray-500 dark:text-gray-400 text-sm mb-6">
          Your leadership clarity system.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label" htmlFor="passphrase">Passphrase</label>
            <input
              id="passphrase"
              type="password"
              className="input"
              value={passphrase}
              onChange={(e) => setPassphrase(e.target.value)}
              autoFocus
              required
            />
          </div>

          {import.meta.env.VITE_DEMO_MODE === 'true' && (
            <p className="text-sm bg-indigo-50 dark:bg-[#1a1e32] text-indigo-700 dark:text-indigo-300 px-3 py-2 rounded-lg">
              Demo mode — passphrase: <strong>demo</strong>
            </p>
          )}

          {error && (
            <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
          )}

          {showSetupLink && (
            <p className="text-sm">
              First time?{' '}
              <Link to="/setup" className="text-indigo-600 dark:text-indigo-400 underline">
                Set up Meridian →
              </Link>
            </p>
          )}

          <button type="submit" className="btn-primary w-full" disabled={loading}>
            {loading ? 'Signing in…' : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  )
}
