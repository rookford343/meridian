import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, ApiError } from '../api/client.js'
import type { DailyCheckin as DailyCheckinType } from '../api/client.js'

const QUESTIONS = [
  { key: 'q1_intention', label: "What's your one non-negotiable win today?", placeholder: 'The single thing that, if done, makes today a success.' },
  { key: 'q2_blocker', label: 'What might pull you off course?', placeholder: 'Fire drills, escalations, back-to-back meetings…' },
  { key: 'q3_anchors', label: 'Which non-negotiables are you protecting today?', placeholder: 'Workout at 6am, family time by 6:30pm…' },
] as const

type FormState = {
  q1_intention: string
  q2_blocker: string
  q3_anchors: string
}

export default function DailyCheckin() {
  const navigate = useNavigate()
  const [checkin, setCheckin] = useState<DailyCheckinType | null>(null)
  const [form, setForm] = useState<FormState>({ q1_intention: '', q2_blocker: '', q3_anchors: '' })
  const [brief, setBrief] = useState<string>('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [completed, setCompleted] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [step, setStep] = useState<'form' | 'brief'>('form')

  useEffect(() => {
    api.checkin.today()
      .then(c => {
        setCheckin(c)
        setForm({
          q1_intention: c.q1_intention ?? '',
          q2_blocker: c.q2_blocker ?? '',
          q3_anchors: c.q3_anchors ?? '',
        })
        if (c.ai_brief) {
          setBrief(c.ai_brief)
          setStep('brief')
        }
        if (c.completed_at) setCompleted(true)
      })
      .catch((e: ApiError) => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  async function saveAnswers() {
    setSaving(true)
    setError(null)
    try {
      await api.checkin.update({
        q1_intention: form.q1_intention,
        q2_blocker: form.q2_blocker || null,
        q3_anchors: form.q3_anchors || null,
      })
    } catch (e) {
      setError((e as ApiError).message)
    } finally {
      setSaving(false)
    }
  }

  async function generateBrief() {
    if (!form.q1_intention.trim()) {
      setError('Answer question 1 before generating your brief.')
      return
    }
    setGenerating(true)
    setError(null)
    setBrief('')
    setStep('brief')

    try {
      await api.checkin.update({
        q1_intention: form.q1_intention,
        q2_blocker: form.q2_blocker || null,
        q3_anchors: form.q3_anchors || null,
      })

      let accumulated = ''
      await api.claude.streamMorningBrief(
        { q1: form.q1_intention, q2: form.q2_blocker, q3: form.q3_anchors },
        (chunk) => {
          accumulated += chunk
          setBrief(accumulated)
        }
      )

      await api.checkin.update({ ai_brief: accumulated, completed: true })
      setCompleted(true)
    } catch {
      setError('Failed to generate brief. Check your Claude API key in Settings.')
      setStep('form')
    } finally {
      setGenerating(false)
    }
  }

  async function skipBrief() {
    setSaving(true)
    try {
      await api.checkin.update({
        q1_intention: form.q1_intention,
        q2_blocker: form.q2_blocker || null,
        q3_anchors: form.q3_anchors || null,
        completed: true,
      })
      setCompleted(true)
      navigate('/north-star')
    } catch (e) {
      setError((e as ApiError).message)
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <div className="card max-w-2xl text-gray-500">Loading…</div>

  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning.' : hour < 17 ? 'Good afternoon.' : 'Good evening.'

  if (completed && step === 'brief' && brief) {
    return (
      <div className="max-w-2xl">
        <div className="mb-4">
          <h1 className="text-2xl font-bold">{greeting}</h1>
          <p className="text-sm text-gray-500">Today's check-in is complete.</p>
        </div>

        <div className="card space-y-4">
          <div>
            <p className="text-xs font-bold tracking-widest text-indigo-500 uppercase mb-2">Your Morning Brief</p>
            <div className="prose dark:prose-invert max-w-none text-sm leading-relaxed whitespace-pre-wrap">{brief}</div>
          </div>
        </div>

        <div className="flex gap-3 mt-4">
          <button onClick={() => navigate('/north-star')} className="btn-primary">Go to North Star</button>
          <button onClick={() => { setStep('form'); setCompleted(false) }} className="btn-secondary">Edit Answers</button>
        </div>
      </div>
    )
  }

  if (step === 'brief' && generating) {
    return (
      <div className="max-w-2xl">
        <div className="mb-4">
          <h1 className="text-2xl font-bold">{greeting}</h1>
        </div>
        <div className="card space-y-4">
          <p className="text-xs font-bold tracking-widest text-indigo-500 uppercase mb-2">Your Morning Brief</p>
          <div className="text-sm leading-relaxed whitespace-pre-wrap text-gray-700 dark:text-gray-300">
            {brief || <span className="text-gray-400 animate-pulse">Generating your brief…</span>}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-2xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">{greeting}</h1>
        <p className="text-sm text-gray-500">Three questions to anchor your day.</p>
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-lg bg-red-50 dark:bg-[#321a1a] text-red-700 dark:text-red-300 text-sm">
          {error}
        </div>
      )}

      {checkin && !checkin.q1_intention && (
        <div className="mb-4 p-3 rounded-lg bg-indigo-50 dark:bg-[#1a1e32] text-indigo-700 dark:text-indigo-300 text-sm">
          Complete your check-in to unlock today's morning brief.
        </div>
      )}

      <div className="card space-y-6">
        {QUESTIONS.map((q, i) => (
          <div key={q.key}>
            <label className="label">
              <span className="text-indigo-500 font-bold mr-2">{i + 1}.</span>
              {q.label}
            </label>
            <textarea
              className="input resize-none"
              rows={2}
              placeholder={q.placeholder}
              value={form[q.key]}
              onChange={e => setForm(prev => ({ ...prev, [q.key]: e.target.value }))}
            />
          </div>
        ))}

        <div className="flex gap-3 flex-wrap pt-2">
          <button
            onClick={generateBrief}
            disabled={generating || !form.q1_intention.trim()}
            className="btn-primary"
          >
            {generating ? 'Generating…' : '✦ Generate Morning Brief'}
          </button>
          <button
            onClick={saveAnswers}
            disabled={saving}
            className="btn-secondary"
          >
            {saving ? 'Saving…' : 'Save'}
          </button>
          <button
            onClick={skipBrief}
            disabled={saving}
            className="btn-ghost"
          >
            Skip brief → North Star
          </button>
        </div>
      </div>

      {brief && step === 'form' && (
        <div className="card mt-4 space-y-3">
          <p className="text-xs font-bold tracking-widest text-indigo-500 uppercase">Today's Brief</p>
          <div className="text-sm leading-relaxed whitespace-pre-wrap text-gray-700 dark:text-gray-300">{brief}</div>
          <button onClick={() => navigate('/north-star')} className="btn-primary mt-2">Go to North Star</button>
        </div>
      )}
    </div>
  )
}
