export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

export const tokenStorage = {
  get(): string | null {
    return localStorage.getItem('meridian_token')
  },
  set(token: string): void {
    localStorage.setItem('meridian_token', token)
  },
  clear(): void {
    localStorage.removeItem('meridian_token')
  },
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = tokenStorage.get()
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined ?? {}),
  }
  if (token) headers['Authorization'] = `Bearer ${token}`

  const res = await fetch(path, { ...options, headers })
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: res.statusText })) as { error?: string }
    throw new ApiError(res.status, body.error ?? res.statusText)
  }
  return res.json() as Promise<T>
}

// --- Shared types ---

export type Profile = {
  id: number
  display_name: string
  title: string
  organization: string
  role_summary: string
  boss_name: string | null
  boss_title: string | null
  team_size: number | null
  created_at: string
  updated_at: string
}

export type NorthStar = {
  id: number
  mission_sentence: string
  top_priorities: string[]
  non_negotiables_summary: string
  theme_word: string | null
  updated_at: string
}

export type Book = {
  id: number
  title: string
  author: string
  status: 'want' | 'reading' | 'done'
  started_at: string | null
  finished_at: string | null
  rating: number | null
  my_notes: string | null
  linked_goal_ids: number[]
  ai_recommended: number
  recommendation_reason: string | null
  sort_order: number
  created_at: string
}

export type Insight = {
  id: number
  book_slug: string
  book_title: string
  concept_name: string
  body: string
  prompt_question: string
  tags: string[]
  created_at: string
}

export type TodayInsight = Insight & {
  daily_id: number
  surfaced_on: string
  dismissed: boolean
  user_response: string | null
}

export type Priority = {
  id: number | string
  title: string
  horizon: 'monthly' | 'quarterly' | 'annual'
  period_label: string
  status: 'on_track' | 'at_risk' | 'blocked' | 'complete'
  boss_verified: number
  boss_verified_at: string | null
  boss_verified_note: string | null
  sort_order: number
  is_confidential?: boolean
  created_at: string
  updated_at: string
}

export type Goal = {
  id: number | string
  category: 'work' | 'personal' | 'idp'
  title: string
  description: string | null
  why: string | null
  success_looks_like: string | null
  target_date: string | null
  status: 'active' | 'paused' | 'complete' | 'dropped'
  linked_book_ids: number[]
  is_confidential?: boolean
  created_at: string
  updated_at: string
}

export type NonNegotiable = {
  id: number
  title: string
  category: 'family' | 'health' | 'learning' | 'faith' | 'recovery' | 'other'
  time_block: string | null
  recurrence: 'daily' | 'weekdays' | 'weekends' | 'weekly' | 'custom'
  custom_days: string[]
  min_duration_minutes: number | null
  notes: string | null
  is_active: number
  created_at: string
}

export type DailyCheckin = {
  id: number
  date: string
  q1_intention: string | null
  q2_blocker: string | null
  q3_anchors: string | null
  ai_brief: string | null
  completed_at: string | null
  created_at: string
}

export type DistractionEntry = {
  id: number
  date: string
  time_logged: string
  type: 'fire_drill' | 'escalation' | 'meeting_request' | 'context_switch' | 'admin' | 'other'
  description: string
  estimated_minutes: number
  was_necessary: number | null
  priority_displaced: number | null
  created_at: string
}

export type DistractionReport = {
  week_start: string
  week_end: string
  total_minutes: number
  total_count: number
  by_type: { type: string; total_minutes: number; count: number }[]
}

export type ShareToken = {
  id: number
  label: string
  created_at: string
  expires_at: string | null
  last_accessed_at: string | null
  is_active: number
}

export type DelegationItem = {
  id: number
  title: string
  delegated_to: string
  context: string | null
  expected_by: string | null
  status: 'active' | 'checking_in' | 'complete' | 'returned'
  check_in_frequency: string | null
  last_checked_in: string | null
  outcome_notes: string | null
  linked_goal_id: number | null
  created_at: string
  updated_at: string
}

export type EnergyWindow = {
  id: number
  label: string
  energy_type: 'deep_work' | 'admin' | 'meetings' | 'creative' | 'recovery'
  days: string[]
  start_time: string
  end_time: string
  is_active: number
  created_at: string
}

export type ReviewPeriod = {
  id: number
  label: string
  start_date: string
  end_date: string
  generated_narrative: string | null
  generated_at: string | null
  created_at: string
}

// --- API client ---

export const api = {
  health(): Promise<{ status: string; version: string }> {
    return request('/api/health')
  },

  auth: {
    async setup(passphrase: string): Promise<{ token: string; setup: boolean }> {
      const result = await request<{ token: string; setup: boolean }>('/api/auth/setup', {
        method: 'POST',
        body: JSON.stringify({ passphrase }),
      })
      tokenStorage.set(result.token)
      return result
    },

    async login(passphrase: string): Promise<{ token: string }> {
      const result = await request<{ token: string }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ passphrase }),
      })
      tokenStorage.set(result.token)
      return result
    },

    me(): Promise<{ id: number; setup_complete: boolean }> {
      return request('/api/auth/me')
    },

    async logout(): Promise<{ ok: boolean }> {
      const result = await request<{ ok: boolean }>('/api/auth/logout', { method: 'POST' })
      tokenStorage.clear()
      return result
    },

    changePassphrase(current_passphrase: string, new_passphrase: string): Promise<{ ok: boolean }> {
      return request('/api/auth/passphrase', {
        method: 'PUT',
        body: JSON.stringify({ current_passphrase, new_passphrase }),
      })
    },
  },

  profile: {
    get(): Promise<Profile> {
      return request('/api/profile')
    },
    update(data: Partial<Omit<Profile, 'id' | 'created_at' | 'updated_at'>>): Promise<Profile> {
      return request('/api/profile', {
        method: 'PUT',
        body: JSON.stringify(data),
      })
    },
  },

  northStar: {
    get(): Promise<NorthStar> {
      return request('/api/north-star')
    },
    update(data: Partial<Omit<NorthStar, 'id' | 'updated_at'>>): Promise<NorthStar> {
      return request('/api/north-star', {
        method: 'PUT',
        body: JSON.stringify(data),
      })
    },
  },

  settings: {
    getApiKeyStatus(): Promise<{ configured: boolean }> {
      return request('/api/settings/api-key')
    },
    saveApiKey(api_key: string): Promise<{ configured: boolean }> {
      return request('/api/settings/api-key', { method: 'PUT', body: JSON.stringify({ api_key }) })
    },
    deleteApiKey(): Promise<{ configured: boolean }> {
      return request('/api/settings/api-key', { method: 'DELETE' })
    },
  },

  claude: {
    generateMission(): Promise<{ mission_sentence: string }> {
      return request('/api/claude/generate-mission', { method: 'POST', body: '{}' })
    },
    async streamMorningBrief(answers: { q1: string; q2: string; q3: string }, onChunk: (text: string) => void): Promise<void> {
      const token = tokenStorage.get()
      const res = await fetch('/api/claude/morning-brief', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(answers),
      })
      if (!res.ok) throw new ApiError(res.status, 'Morning brief failed')
      const reader = res.body?.getReader()
      if (!reader) return
      const decoder = new TextDecoder()
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        const lines = decoder.decode(value).split('\n').filter(l => l.startsWith('data: '))
        for (const line of lines) {
          const data = line.slice(6)
          if (data === '[DONE]') return
          try {
            const parsed = JSON.parse(data) as { text: string }
            onChunk(parsed.text)
          } catch { /* skip malformed chunks */ }
        }
      }
    },
  },

  books: {
    list(): Promise<Book[]> {
      return request('/api/books')
    },
    create(data: Omit<Book, 'id' | 'ai_recommended' | 'recommendation_reason' | 'created_at'>): Promise<Book> {
      return request('/api/books', { method: 'POST', body: JSON.stringify(data) })
    },
    update(id: number, data: Partial<Omit<Book, 'id' | 'ai_recommended' | 'recommendation_reason' | 'created_at'>>): Promise<Book> {
      return request(`/api/books/${id}`, { method: 'PUT', body: JSON.stringify(data) })
    },
    delete(id: number): Promise<{ ok: boolean }> {
      return request(`/api/books/${id}`, { method: 'DELETE' })
    },
  },

  insights: {
    list(book?: string): Promise<Insight[]> {
      const qs = book ? `?book=${book}` : ''
      return request(`/api/insights${qs}`)
    },
    today(): Promise<TodayInsight> {
      return request('/api/insights/today')
    },
    dismiss(): Promise<{ ok: boolean }> {
      return request('/api/insights/today/dismiss', { method: 'PUT', body: '{}' })
    },
    respond(response: string): Promise<{ ok: boolean }> {
      return request('/api/insights/today/respond', { method: 'PUT', body: JSON.stringify({ response }) })
    },
  },

  priorities: {
    list(): Promise<Priority[]> {
      return request('/api/priorities')
    },
    create(data: Omit<Priority, 'id' | 'boss_verified' | 'boss_verified_at' | 'boss_verified_note' | 'created_at' | 'updated_at'> & { is_confidential?: boolean }): Promise<Priority> {
      return request('/api/priorities', { method: 'POST', body: JSON.stringify(data) })
    },
    update(id: number | string, data: Partial<Omit<Priority, 'id' | 'boss_verified' | 'boss_verified_at' | 'boss_verified_note' | 'created_at' | 'updated_at'>>): Promise<Priority> {
      return request(`/api/priorities/${id}`, { method: 'PUT', body: JSON.stringify(data) })
    },
    verifyBoss(id: number | string, note?: string): Promise<Priority> {
      return request(`/api/priorities/${id}/verify-boss`, { method: 'PUT', body: JSON.stringify({ note }) })
    },
    delete(id: number | string): Promise<{ ok: boolean }> {
      return request(`/api/priorities/${id}`, { method: 'DELETE' })
    },
  },

  goals: {
    list(category?: Goal['category']): Promise<Goal[]> {
      const qs = category ? `?category=${category}` : ''
      return request(`/api/goals${qs}`)
    },
    create(data: Omit<Goal, 'id' | 'created_at' | 'updated_at'>): Promise<Goal> {
      return request('/api/goals', { method: 'POST', body: JSON.stringify(data) })
    },
    update(id: number | string, data: Partial<Omit<Goal, 'id' | 'created_at' | 'updated_at'>>): Promise<Goal> {
      return request(`/api/goals/${id}`, { method: 'PUT', body: JSON.stringify(data) })
    },
    delete(id: number | string): Promise<{ ok: boolean }> {
      return request(`/api/goals/${id}`, { method: 'DELETE' })
    },
  },

  checkin: {
    today(): Promise<DailyCheckin> {
      return request('/api/checkin/today')
    },
    update(data: {
      q1_intention?: string
      q2_blocker?: string | null
      q3_anchors?: string | null
      ai_brief?: string | null
      completed?: boolean
    }): Promise<DailyCheckin> {
      return request('/api/checkin/today', { method: 'PUT', body: JSON.stringify(data) })
    },
  },

  distractions: {
    list(since?: string): Promise<DistractionEntry[]> {
      const qs = since ? `?since=${since}` : ''
      return request(`/api/distractions${qs}`)
    },
    report(): Promise<DistractionReport> {
      return request('/api/distractions/report')
    },
    create(data: {
      type: DistractionEntry['type']
      description: string
      estimated_minutes: number
      was_necessary?: boolean | null
      priority_displaced?: number | null
      date?: string
    }): Promise<DistractionEntry> {
      return request('/api/distractions', { method: 'POST', body: JSON.stringify(data) })
    },
    delete(id: number): Promise<{ ok: boolean }> {
      return request(`/api/distractions/${id}`, { method: 'DELETE' })
    },
  },

  nonNegotiables: {
    list(): Promise<NonNegotiable[]> {
      return request('/api/non-negotiables')
    },
    create(data: Omit<NonNegotiable, 'id' | 'is_active' | 'created_at'>): Promise<NonNegotiable> {
      return request('/api/non-negotiables', {
        method: 'POST',
        body: JSON.stringify(data),
      })
    },
    update(id: number, data: Partial<Omit<NonNegotiable, 'id' | 'is_active' | 'created_at'>>): Promise<NonNegotiable> {
      return request(`/api/non-negotiables/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      })
    },
    delete(id: number): Promise<{ ok: boolean }> {
      return request(`/api/non-negotiables/${id}`, { method: 'DELETE' })
    },
  },

  team: {
    listTokens(): Promise<ShareToken[]> {
      return request('/api/team/tokens')
    },
    createToken(data: { label: string; expires_at?: string | null }): Promise<ShareToken & { token: string }> {
      return request('/api/team/tokens', { method: 'POST', body: JSON.stringify(data) })
    },
    deleteToken(id: number): Promise<{ ok: boolean }> {
      return request(`/api/team/tokens/${id}`, { method: 'DELETE' })
    },
    getSharedView(token: string): Promise<{
      profile: object | null
      north_star: object | null
      priorities: object[]
      goals: object[]
      books: object[]
      non_negotiables: object[]
    }> {
      return request(`/api/shared/${token}`)
    },
  },

  delegation: {
    list(all?: boolean): Promise<DelegationItem[]> {
      return request(all ? '/api/delegation?all=1' : '/api/delegation')
    },
    create(data: Omit<DelegationItem, 'id' | 'created_at' | 'updated_at'>): Promise<DelegationItem> {
      return request('/api/delegation', { method: 'POST', body: JSON.stringify(data) })
    },
    update(id: number, data: Partial<Omit<DelegationItem, 'id' | 'created_at' | 'updated_at'>>): Promise<DelegationItem> {
      return request(`/api/delegation/${id}`, { method: 'PUT', body: JSON.stringify(data) })
    },
    delete(id: number): Promise<{ ok: boolean }> {
      return request(`/api/delegation/${id}`, { method: 'DELETE' })
    },
  },

  reviewPeriods: {
    list(): Promise<ReviewPeriod[]> {
      return request('/api/review-periods')
    },
    create(data: { label: string; start_date: string; end_date: string }): Promise<ReviewPeriod> {
      return request('/api/review-periods', { method: 'POST', body: JSON.stringify(data) })
    },
    generate(id: number): Promise<ReviewPeriod> {
      return request(`/api/review-periods/${id}/generate`, { method: 'POST', body: '{}' })
    },
    delete(id: number): Promise<{ ok: boolean }> {
      return request(`/api/review-periods/${id}`, { method: 'DELETE' })
    },
  },

  claudeExtended: {
    readingPlan(): Promise<{ plan: { id: number; title: string; reason: string }[] }> {
      return request('/api/claude/reading-plan', { method: 'POST', body: '{}' })
    },
    recommendBooks(): Promise<{ recommendations: { title: string; author: string; reason: string }[] }> {
      return request('/api/claude/recommend-books', { method: 'POST', body: '{}' })
    },
    coachingQuestion(): Promise<{ question: string }> {
      return request('/api/claude/coaching-question', { method: 'POST', body: '{}' })
    },
  },

  energyWindows: {
    list(): Promise<EnergyWindow[]> {
      return request('/api/energy-windows')
    },
    create(data: Omit<EnergyWindow, 'id' | 'is_active' | 'created_at'>): Promise<EnergyWindow> {
      return request('/api/energy-windows', { method: 'POST', body: JSON.stringify(data) })
    },
    update(id: number, data: Partial<Omit<EnergyWindow, 'id' | 'created_at'>>): Promise<EnergyWindow> {
      return request(`/api/energy-windows/${id}`, { method: 'PUT', body: JSON.stringify(data) })
    },
    delete(id: number): Promise<{ ok: boolean }> {
      return request(`/api/energy-windows/${id}`, { method: 'DELETE' })
    },
  },
}
