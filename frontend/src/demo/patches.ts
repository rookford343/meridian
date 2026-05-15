import { api, tokenStorage, ApiError } from '../api/client.js'
import type {
  Book,
  DailyCheckin,
  DelegationItem,
  DistractionEntry,
  EnergyWindow,
  Goal,
  NonNegotiable,
  Priority,
  ReviewPeriod,
  ShareToken,
} from '../api/client.js'
import {
  demoBooks,
  demoCheckin,
  demoDelegation,
  demoDistractions,
  demoDistractionsReport,
  demoEnergyWindows,
  demoGoals,
  demoInsights,
  demoNonNegotiables,
  demoNorthStar,
  demoPriorities,
  demoProfile,
  demoReviewPeriods,
  demoShareTokens,
  demoTodayInsight,
} from './data.js'

// --- Local helpers -------------------------------------------------------

const nowIso = (): string => new Date().toISOString()
const todayDate = (): string => new Date().toISOString().slice(0, 10)

const nextId = (arr: { id: number | string }[]): number => {
  if (arr.length === 0) return 1
  return Math.max(0, ...arr.map((x) => Number(x.id))) + 1
}

const findIdx = <T extends { id: number | string }>(
  arr: T[],
  id: number | string,
): number => arr.findIndex((x) => Number(x.id) === Number(id))

const okTrue = async (): Promise<{ ok: boolean }> => ({ ok: true })

// --- Patch entry point ---------------------------------------------------

export function applyDemoPatches(): void {
  tokenStorage.set('demo-token')

  // -------------------------------------------------------------- auth ---

  api.auth.login = async (passphrase: string) => {
    if (passphrase !== 'demo') {
      throw new ApiError(401, 'Wrong passphrase — use: demo')
    }
    tokenStorage.set('demo-token')
    return { token: 'demo-token' }
  }

  api.auth.me = async () => ({ id: 1, setup_complete: true })

  api.auth.logout = async () => {
    tokenStorage.clear()
    return { ok: true }
  }

  api.auth.changePassphrase = async () => {
    throw new ApiError(403, 'Passphrase cannot be changed in demo mode')
  }

  api.auth.setup = async () => {
    throw new ApiError(409, 'Already configured')
  }

  // ----------------------------------------------------------- profile ---

  api.profile.get = async () => ({ ...demoProfile })

  api.profile.update = async (data) => {
    Object.assign(demoProfile, data, { updated_at: nowIso() })
    return { ...demoProfile }
  }

  // -------------------------------------------------------- north star ---

  api.northStar.get = async () => ({ ...demoNorthStar })

  api.northStar.update = async (data) => {
    Object.assign(demoNorthStar, data, { updated_at: nowIso() })
    return { ...demoNorthStar }
  }

  // ---------------------------------------------------------- settings ---

  api.settings.getApiKeyStatus = async () => ({ configured: true })
  api.settings.saveApiKey = async () => ({ configured: true })
  api.settings.deleteApiKey = async () => ({ configured: false })

  // ------------------------------------------------------------ claude ---

  api.claude.generateMission = async () => ({
    mission_sentence:
      "Ship a reliable platform, grow a self-sufficient team, and stay anchored to what matters most.",
  })

  api.claude.streamMorningBrief = async (_answers, onChunk) => {
    const brief =
      "Good morning, Alex. Here's your brief.\n\nYour one win today: get the hiring rubric to Jordan. That single action unblocks the full IC loop — Priya is ready, Jordan is waiting. Everything else can flex around it.\n\nWatch the 2pm deploy. The API gateway change is staging-tested but the first 30 minutes in prod are the ones that matter. Keep a window open, stay off Zoom.\n\nZoom out for a second: three of your six priorities are on track. The at-risk item is the API gateway milestone — today's work serves exactly that. Any decision that doesn't move the gateway forward is a distraction.\n\nFamily dinner at 7. Honor it. The work will still be there tomorrow."

    // Stream in 4-word chunks at 50ms intervals to mimic the SSE pipeline.
    const words = brief.split(' ')
    for (let i = 0; i < words.length; i += 4) {
      const chunk = words.slice(i, i + 4).join(' ') + (i + 4 < words.length ? ' ' : '')
      onChunk(chunk)
      await new Promise<void>((resolve) => setTimeout(resolve, 50))
    }
  }

  // ------------------------------------------------------------- books ---

  api.books.list = async () => [...demoBooks]

  api.books.create = async (data) => {
    const newBook: Book = {
      id: nextId(demoBooks),
      title: data.title,
      author: data.author,
      status: data.status,
      started_at: data.started_at ?? null,
      finished_at: data.finished_at ?? null,
      rating: data.rating ?? null,
      my_notes: data.my_notes ?? null,
      linked_goal_ids: data.linked_goal_ids ?? [],
      ai_recommended: 0,
      recommendation_reason: null,
      sort_order: data.sort_order ?? demoBooks.length,
      created_at: nowIso(),
    }
    demoBooks.push(newBook)
    return { ...newBook }
  }

  api.books.update = async (id, data) => {
    const idx = findIdx(demoBooks, id)
    if (idx === -1) throw new ApiError(404, `Book ${id} not found`)
    Object.assign(demoBooks[idx]!, data)
    return { ...demoBooks[idx]! }
  }

  api.books.delete = async (id) => {
    const idx = findIdx(demoBooks, id)
    if (idx === -1) throw new ApiError(404, `Book ${id} not found`)
    demoBooks.splice(idx, 1)
    return { ok: true }
  }

  // ---------------------------------------------------------- insights ---

  api.insights.list = async (book) => {
    if (book) return demoInsights.filter((i) => i.book_slug === book).map((i) => ({ ...i }))
    return demoInsights.map((i) => ({ ...i }))
  }

  api.insights.today = async () => ({ ...demoTodayInsight })

  api.insights.dismiss = async () => {
    demoTodayInsight.dismissed = true
    return { ok: true }
  }

  api.insights.respond = async (response: string) => {
    demoTodayInsight.user_response = response
    return { ok: true }
  }

  // -------------------------------------------------------- priorities ---

  api.priorities.list = async () => [...demoPriorities]

  api.priorities.create = async (data) => {
    const newPriority: Priority = {
      id: nextId(demoPriorities),
      title: data.title,
      horizon: data.horizon,
      period_label: data.period_label,
      status: data.status,
      boss_verified: 0,
      boss_verified_at: null,
      boss_verified_note: null,
      sort_order: data.sort_order ?? demoPriorities.length,
      is_confidential: data.is_confidential,
      created_at: nowIso(),
      updated_at: nowIso(),
    }
    demoPriorities.push(newPriority)
    return { ...newPriority }
  }

  api.priorities.update = async (id, data) => {
    const idx = findIdx(demoPriorities, id)
    if (idx === -1) throw new ApiError(404, `Priority ${id} not found`)
    Object.assign(demoPriorities[idx]!, data, { updated_at: nowIso() })
    return { ...demoPriorities[idx]! }
  }

  api.priorities.verifyBoss = async (id, note) => {
    const idx = findIdx(demoPriorities, id)
    if (idx === -1) throw new ApiError(404, `Priority ${id} not found`)
    demoPriorities[idx]!.boss_verified = 1
    demoPriorities[idx]!.boss_verified_at = nowIso()
    demoPriorities[idx]!.boss_verified_note = note ?? null
    demoPriorities[idx]!.updated_at = nowIso()
    return { ...demoPriorities[idx]! }
  }

  api.priorities.delete = async (id) => {
    const idx = findIdx(demoPriorities, id)
    if (idx === -1) throw new ApiError(404, `Priority ${id} not found`)
    demoPriorities.splice(idx, 1)
    return { ok: true }
  }

  // ------------------------------------------------------------- goals ---

  api.goals.list = async (category) => {
    const source = category
      ? demoGoals.filter((g) => g.category === category)
      : demoGoals
    return source.map((g) => ({ ...g }))
  }

  api.goals.create = async (data) => {
    const newGoal: Goal = {
      id: nextId(demoGoals),
      category: data.category,
      title: data.title,
      description: data.description ?? null,
      why: data.why ?? null,
      success_looks_like: data.success_looks_like ?? null,
      target_date: data.target_date ?? null,
      status: data.status,
      linked_book_ids: data.linked_book_ids ?? [],
      is_confidential: data.is_confidential,
      created_at: nowIso(),
      updated_at: nowIso(),
    }
    demoGoals.push(newGoal)
    return { ...newGoal }
  }

  api.goals.update = async (id, data) => {
    const idx = findIdx(demoGoals, id)
    if (idx === -1) throw new ApiError(404, `Goal ${id} not found`)
    Object.assign(demoGoals[idx]!, data, { updated_at: nowIso() })
    return { ...demoGoals[idx]! }
  }

  api.goals.delete = async (id) => {
    const idx = findIdx(demoGoals, id)
    if (idx === -1) throw new ApiError(404, `Goal ${id} not found`)
    demoGoals.splice(idx, 1)
    return { ok: true }
  }

  // ----------------------------------------------------------- checkin ---

  api.checkin.today = async () => ({ ...demoCheckin })

  api.checkin.update = async (data) => {
    const { completed, ...rest } = data
    Object.assign(demoCheckin, rest)
    if (completed === true) demoCheckin.completed_at = nowIso()
    else if (completed === false) demoCheckin.completed_at = null
    return { ...demoCheckin } as DailyCheckin
  }

  // ------------------------------------------------------ distractions ---

  api.distractions.list = async (since) => {
    if (since) {
      return demoDistractions
        .filter((d) => d.date >= since)
        .map((d) => ({ ...d }))
    }
    return demoDistractions.map((d) => ({ ...d }))
  }

  api.distractions.report = async () => ({
    ...demoDistractionsReport,
    by_type: demoDistractionsReport.by_type.map((b) => ({ ...b })),
  })

  api.distractions.create = async (data) => {
    const newEntry: DistractionEntry = {
      id: nextId(demoDistractions),
      date: data.date ?? todayDate(),
      time_logged: nowIso(),
      type: data.type,
      description: data.description,
      estimated_minutes: data.estimated_minutes,
      was_necessary:
        data.was_necessary == null ? null : data.was_necessary ? 1 : 0,
      priority_displaced: data.priority_displaced ?? null,
      created_at: nowIso(),
    }
    demoDistractions.unshift(newEntry)
    return { ...newEntry }
  }

  api.distractions.delete = async (id) => {
    const idx = findIdx(demoDistractions, id)
    if (idx === -1) throw new ApiError(404, `Distraction ${id} not found`)
    demoDistractions.splice(idx, 1)
    return { ok: true }
  }

  // --------------------------------------------------- non-negotiables ---

  api.nonNegotiables.list = async () => [...demoNonNegotiables]

  api.nonNegotiables.create = async (data) => {
    const newItem: NonNegotiable = {
      id: nextId(demoNonNegotiables),
      title: data.title,
      category: data.category,
      time_block: data.time_block ?? null,
      recurrence: data.recurrence,
      custom_days: data.custom_days ?? [],
      min_duration_minutes: data.min_duration_minutes ?? null,
      notes: data.notes ?? null,
      is_active: 1,
      created_at: nowIso(),
    }
    demoNonNegotiables.push(newItem)
    return { ...newItem }
  }

  api.nonNegotiables.update = async (id, data) => {
    const idx = findIdx(demoNonNegotiables, id)
    if (idx === -1) throw new ApiError(404, `Non-negotiable ${id} not found`)
    Object.assign(demoNonNegotiables[idx]!, data)
    return { ...demoNonNegotiables[idx]! }
  }

  api.nonNegotiables.delete = async (id) => {
    const idx = findIdx(demoNonNegotiables, id)
    if (idx === -1) throw new ApiError(404, `Non-negotiable ${id} not found`)
    demoNonNegotiables.splice(idx, 1)
    return { ok: true }
  }

  // -------------------------------------------------------------- team ---

  api.team.listTokens = async () => [...demoShareTokens]

  api.team.createToken = async (data) => {
    const id = nextId(demoShareTokens)
    const newToken: ShareToken = {
      id,
      label: data.label,
      created_at: nowIso(),
      expires_at: data.expires_at ?? null,
      last_accessed_at: null,
      is_active: 1,
    }
    demoShareTokens.push(newToken)
    return { ...newToken, token: `demo-share-${id}` }
  }

  api.team.deleteToken = async (id) => {
    const idx = findIdx(demoShareTokens, id)
    if (idx === -1) throw new ApiError(404, `Share token ${id} not found`)
    demoShareTokens[idx]!.is_active = 0
    return { ok: true }
  }

  api.team.getSharedView = async () => ({
    profile: { ...demoProfile },
    north_star: { ...demoNorthStar },
    priorities: demoPriorities
      .filter((p) => !p.is_confidential)
      .map((p) => ({ ...p })),
    goals: demoGoals.filter((g) => !g.is_confidential).map((g) => ({ ...g })),
    books: demoBooks.map((b) => ({ ...b })),
    non_negotiables: demoNonNegotiables.map((n) => ({ ...n })),
  })

  // -------------------------------------------------------- delegation ---

  api.delegation.list = async (all) => {
    const source = all
      ? demoDelegation
      : demoDelegation.filter(
          (d) => d.status === 'active' || d.status === 'checking_in',
        )
    return source.map((d) => ({ ...d }))
  }

  api.delegation.create = async (data) => {
    const newItem: DelegationItem = {
      id: nextId(demoDelegation),
      title: data.title,
      delegated_to: data.delegated_to,
      context: data.context ?? null,
      expected_by: data.expected_by ?? null,
      status: data.status,
      check_in_frequency: data.check_in_frequency ?? null,
      last_checked_in: data.last_checked_in ?? null,
      outcome_notes: data.outcome_notes ?? null,
      linked_goal_id: data.linked_goal_id ?? null,
      created_at: nowIso(),
      updated_at: nowIso(),
    }
    demoDelegation.push(newItem)
    return { ...newItem }
  }

  api.delegation.update = async (id, data) => {
    const idx = findIdx(demoDelegation, id)
    if (idx === -1) throw new ApiError(404, `Delegation ${id} not found`)
    Object.assign(demoDelegation[idx]!, data, { updated_at: nowIso() })
    return { ...demoDelegation[idx]! }
  }

  api.delegation.delete = async (id) => {
    const idx = findIdx(demoDelegation, id)
    if (idx === -1) throw new ApiError(404, `Delegation ${id} not found`)
    demoDelegation.splice(idx, 1)
    return { ok: true }
  }

  // ----------------------------------------------------- review periods ---

  api.reviewPeriods.list = async () => [...demoReviewPeriods]

  api.reviewPeriods.create = async (data) => {
    const newPeriod: ReviewPeriod = {
      id: nextId(demoReviewPeriods),
      label: data.label,
      start_date: data.start_date,
      end_date: data.end_date,
      generated_narrative: null,
      generated_at: null,
      created_at: nowIso(),
    }
    demoReviewPeriods.push(newPeriod)
    return { ...newPeriod }
  }

  api.reviewPeriods.generate = async (id) => {
    const idx = findIdx(demoReviewPeriods, id)
    if (idx === -1) throw new ApiError(404, `Review period ${id} not found`)
    demoReviewPeriods[idx]!.generated_narrative =
      "Q2 is 8 weeks in. The API gateway milestone is at risk but recoverable — staging tests are green and the deploy window is locked for next Tuesday. The IC hiring loop is on track with Priya owning end-to-end execution; first offer is out, second loop is mid-cycle.\n\nDistraction load is higher than Q1 — escalations and fire drills account for most of the week-over-week increase, which lines up with the gateway cutover work. P1 incidents are trending down (currently on pace for 7, matching the quarterly target). Deploy-time work has started but no measurable improvement yet; the CircleCI-to-GHA migration is the lead-in for that.\n\nWhat to protect for the rest of Q2: the gateway milestone, the second IC offer, and the morning deep-work block. Everything else is negotiable. Half-marathon training is the steady backbone — keep it."
    demoReviewPeriods[idx]!.generated_at = nowIso()
    return { ...demoReviewPeriods[idx]! }
  }

  api.reviewPeriods.delete = async (id) => {
    const idx = findIdx(demoReviewPeriods, id)
    if (idx === -1) throw new ApiError(404, `Review period ${id} not found`)
    demoReviewPeriods.splice(idx, 1)
    return { ok: true }
  }

  // --------------------------------------------------- claude extended ---

  api.claudeExtended.readingPlan = async () => ({
    plan: [
      {
        id: 101,
        title: 'An Elegant Puzzle',
        reason: 'Directly addresses your org design challenges in Q2.',
      },
      {
        id: 103,
        title: 'Thinking in Systems',
        reason: 'Supports your IDP goal of becoming a systems thinker.',
      },
    ],
  })

  api.claudeExtended.recommendBooks = async () => ({
    recommendations: [
      {
        title: "The Manager's Path",
        author: 'Camille Fournier',
        reason: 'Canonical guide for engineering leaders at your stage.',
      },
      {
        title: 'Accelerate',
        author: 'Forsgren, Humble, Kim',
        reason: 'Directly relevant to your deploy-time reduction goal.',
      },
      {
        title: 'Radical Candor',
        author: 'Kim Scott',
        reason: 'Given your focus on 1:1s and team growth.',
      },
    ],
  })

  api.claudeExtended.coachingQuestion = async () => ({
    question:
      'Where are you still the bottleneck in decisions your team should own?',
  })

  // ---------------------------------------------------- energy windows ---

  api.energyWindows.list = async () => [...demoEnergyWindows]

  api.energyWindows.create = async (data) => {
    const newWindow: EnergyWindow = {
      id: nextId(demoEnergyWindows),
      label: data.label,
      energy_type: data.energy_type,
      days: data.days,
      start_time: data.start_time,
      end_time: data.end_time,
      is_active: 1,
      created_at: nowIso(),
    }
    demoEnergyWindows.push(newWindow)
    return { ...newWindow }
  }

  api.energyWindows.update = async (id, data) => {
    const idx = findIdx(demoEnergyWindows, id)
    if (idx === -1) throw new ApiError(404, `Energy window ${id} not found`)
    Object.assign(demoEnergyWindows[idx]!, data)
    return { ...demoEnergyWindows[idx]! }
  }

  api.energyWindows.delete = async (id) => {
    const idx = findIdx(demoEnergyWindows, id)
    if (idx === -1) throw new ApiError(404, `Energy window ${id} not found`)
    demoEnergyWindows.splice(idx, 1)
    return { ok: true }
  }

  // Silence unused-helper lint for a helper we kept for future patch growth.
  void okTrue
}
