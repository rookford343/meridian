import type {
  Book,
  DailyCheckin,
  DelegationItem,
  DistractionEntry,
  DistractionReport,
  EnergyWindow,
  Goal,
  Insight,
  NonNegotiable,
  NorthStar,
  Priority,
  Profile,
  ReviewPeriod,
  ShareToken,
  TodayInsight,
} from '../api/client.js'

// --- Time helpers --------------------------------------------------------

const today = new Date().toISOString().slice(0, 10)
const daysAgo = (n: number): string =>
  new Date(Date.now() - n * 86_400_000).toISOString().slice(0, 10)
const ts = (d = 0): string =>
  new Date(Date.now() - d * 86_400_000).toISOString()

// --- Profile -------------------------------------------------------------

export let demoProfile: Profile = {
  id: 1,
  display_name: 'Alex Morgan',
  title: 'Director of Engineering',
  organization: 'Meridian Systems',
  role_summary:
    "Leading a cross-functional engineering team of 8 through Q2 feature delivery, platform reliability, and a hiring push for two senior ICs. Reporting to Jordan Lee, VP of Product.",
  boss_name: 'Jordan Lee',
  boss_title: 'VP of Product',
  team_size: 8,
  created_at: ts(90),
  updated_at: ts(5),
}

// --- North Star ----------------------------------------------------------

export let demoNorthStar: NorthStar = {
  id: 1,
  mission_sentence:
    "Ship a reliable Q2 platform, grow a team that doesn't need me in every decision, and stay present for my family.",
  top_priorities: [
    'Ship the Q2 API gateway milestone on schedule',
    'Close two senior IC hires by June 30',
    'Reduce P1 incident rate by 40%',
  ],
  non_negotiables_summary:
    'Morning workout before 8am. No meetings before 9am. Family dinner by 7pm. One full rest day per week.',
  theme_word: 'Leverage',
  updated_at: ts(3),
}

// --- Books ---------------------------------------------------------------

export let demoBooks: Book[] = [
  {
    id: 101,
    title: 'An Elegant Puzzle',
    author: 'Will Larson',
    status: 'reading',
    started_at: daysAgo(14),
    finished_at: null,
    rating: null,
    my_notes: 'Chapter on org debt is hitting different right now.',
    linked_goal_ids: [103],
    ai_recommended: 0,
    recommendation_reason: null,
    sort_order: 0,
    created_at: ts(20),
  },
  {
    id: 102,
    title: 'The Five Dysfunctions of a Team',
    author: 'Patrick Lencioni',
    status: 'done',
    started_at: daysAgo(45),
    finished_at: daysAgo(30),
    rating: 5,
    my_notes:
      'Changed how I run 1:1s — I now open every one by checking in on trust first.',
    linked_goal_ids: [],
    ai_recommended: 0,
    recommendation_reason: null,
    sort_order: 1,
    created_at: ts(50),
  },
  {
    id: 103,
    title: 'Thinking in Systems',
    author: 'Donella Meadows',
    status: 'want',
    started_at: null,
    finished_at: null,
    rating: null,
    my_notes: null,
    linked_goal_ids: [],
    ai_recommended: 0,
    recommendation_reason: null,
    sort_order: 2,
    created_at: ts(15),
  },
  {
    id: 104,
    title: 'Turn the Ship Around!',
    author: 'L. David Marquet',
    status: 'done',
    started_at: daysAgo(80),
    finished_at: daysAgo(60),
    rating: 4,
    my_notes: 'Intent-based leadership is the right frame for where we are.',
    linked_goal_ids: [],
    ai_recommended: 0,
    recommendation_reason: null,
    sort_order: 3,
    created_at: ts(85),
  },
  {
    id: 105,
    title: 'Staff Engineer',
    author: 'Will Larson',
    status: 'want',
    started_at: null,
    finished_at: null,
    rating: null,
    my_notes: null,
    linked_goal_ids: [106],
    ai_recommended: 1,
    recommendation_reason:
      'Matches your IDP goal around growing principal engineers on your team.',
    sort_order: 4,
    created_at: ts(7),
  },
]

// --- Priorities ----------------------------------------------------------

export let demoPriorities: Priority[] = [
  {
    id: 101,
    title: 'Complete hiring loop for Backend IC #1',
    horizon: 'monthly',
    period_label: 'May 2025',
    status: 'on_track',
    boss_verified: 1,
    boss_verified_at: ts(4),
    boss_verified_note: 'Jordan confirmed this unblocks Q3 roadmap',
    sort_order: 0,
    created_at: ts(20),
    updated_at: ts(2),
  },
  {
    id: 102,
    title: 'Deliver API gateway milestone',
    horizon: 'monthly',
    period_label: 'May 2025',
    status: 'at_risk',
    boss_verified: 0,
    boss_verified_at: null,
    boss_verified_note: null,
    sort_order: 1,
    created_at: ts(20),
    updated_at: ts(1),
  },
  {
    id: 103,
    title: 'Ship Q2 roadmap (5 of 7 features)',
    horizon: 'quarterly',
    period_label: 'Q2 2025',
    status: 'on_track',
    boss_verified: 1,
    boss_verified_at: ts(10),
    boss_verified_note: null,
    sort_order: 2,
    created_at: ts(60),
    updated_at: ts(3),
  },
  {
    id: 104,
    title: 'Reduce P1 incidents from 12 to 7',
    horizon: 'quarterly',
    period_label: 'Q2 2025',
    status: 'on_track',
    boss_verified: 0,
    boss_verified_at: null,
    boss_verified_note: null,
    sort_order: 3,
    created_at: ts(60),
    updated_at: ts(5),
  },
  {
    id: 105,
    title: 'Hire and onboard 2 senior ICs',
    horizon: 'annual',
    period_label: '2025',
    status: 'on_track',
    boss_verified: 0,
    boss_verified_at: null,
    boss_verified_note: null,
    sort_order: 4,
    created_at: ts(120),
    updated_at: ts(7),
  },
  {
    id: 106,
    title: 'Build engineering brand externally',
    horizon: 'annual',
    period_label: '2025',
    status: 'on_track',
    boss_verified: 0,
    boss_verified_at: null,
    boss_verified_note: null,
    sort_order: 5,
    created_at: ts(120),
    updated_at: ts(14),
  },
]

// --- Goals ---------------------------------------------------------------

export let demoGoals: Goal[] = [
  {
    id: 101,
    category: 'work',
    title: 'Ship Q2 API Gateway',
    description: null,
    why: "Unlocks the partner integration we've been blocked on for two quarters.",
    success_looks_like:
      'API gateway in prod with <50ms p99 and zero downtime deploy.',
    target_date: '2025-06-30',
    status: 'active',
    linked_book_ids: [],
    created_at: ts(60),
    updated_at: ts(2),
  },
  {
    id: 102,
    category: 'work',
    title: 'Close 2 senior IC hires by June',
    description: null,
    why: 'Current team is at capacity. Adding two ICs buys us 18 months of runway.',
    success_looks_like:
      'Offers accepted and start dates confirmed for both roles.',
    target_date: '2025-06-30',
    status: 'active',
    linked_book_ids: [],
    created_at: ts(60),
    updated_at: ts(2),
  },
  {
    id: 103,
    category: 'idp',
    title: 'Become a better systems thinker',
    description: null,
    why: 'I keep solving symptoms instead of root causes.',
    success_looks_like:
      'I can map a system feedback loop for any team-level problem without help.',
    target_date: null,
    status: 'active',
    linked_book_ids: [101, 103],
    created_at: ts(45),
    updated_at: ts(4),
  },
  {
    id: 104,
    category: 'personal',
    title: 'Run a half marathon in September',
    description: null,
    why: 'Physical baseline matters for everything else.',
    success_looks_like: 'Cross the finish line. Time is secondary.',
    target_date: '2025-09-15',
    status: 'active',
    linked_book_ids: [],
    created_at: ts(75),
    updated_at: ts(6),
  },
  {
    id: 105,
    category: 'personal',
    title: 'Read 12 books this year',
    description: null,
    why: null,
    success_looks_like:
      '12 done by Dec 31, at least half tied to active goals.',
    target_date: null,
    status: 'active',
    linked_book_ids: [101, 102, 103, 104, 105],
    created_at: ts(120),
    updated_at: ts(7),
  },
  {
    id: 106,
    category: 'idp',
    title: 'Give a conference talk in 2025',
    description: null,
    why: 'Externally sharing what we’re building builds credibility and attracts talent.',
    success_looks_like:
      'Talk accepted and delivered at a relevant eng leadership conference.',
    target_date: null,
    status: 'paused',
    linked_book_ids: [],
    created_at: ts(90),
    updated_at: ts(20),
  },
  {
    id: 107,
    category: 'work',
    title: 'Cut deploy time from 22min to 8min',
    description: null,
    why: '22-minute deploy cycles are killing flow state and slowing incident response.',
    success_looks_like: 'p50 deploy under 8min for 30 consecutive days.',
    target_date: null,
    status: 'active',
    linked_book_ids: [],
    created_at: ts(40),
    updated_at: ts(3),
  },
]

// --- Non-negotiables -----------------------------------------------------

export let demoNonNegotiables: NonNegotiable[] = [
  {
    id: 101,
    title: 'Morning workout',
    category: 'health',
    time_block: '06:00–07:00',
    recurrence: 'weekdays',
    custom_days: [],
    min_duration_minutes: 45,
    notes: null,
    is_active: 1,
    created_at: ts(120),
  },
  {
    id: 102,
    title: 'Daily check-in journaling',
    category: 'learning',
    time_block: '08:15–08:30',
    recurrence: 'weekdays',
    custom_days: [],
    min_duration_minutes: 15,
    notes: null,
    is_active: 1,
    created_at: ts(90),
  },
  {
    id: 103,
    title: 'Family dinner',
    category: 'family',
    time_block: '19:00–20:00',
    recurrence: 'weekdays',
    custom_days: [],
    min_duration_minutes: 60,
    notes: null,
    is_active: 1,
    created_at: ts(120),
  },
  {
    id: 104,
    title: 'Weekly 1:1 with every direct report',
    category: 'other',
    time_block: null,
    recurrence: 'weekly',
    custom_days: [],
    min_duration_minutes: null,
    notes: 'Never cancel. Even 15 minutes is better than nothing.',
    is_active: 1,
    created_at: ts(120),
  },
  {
    id: 105,
    title: 'Sunday planning block',
    category: 'other',
    time_block: '20:00–21:00',
    recurrence: 'weekends',
    custom_days: ['sun'],
    min_duration_minutes: 60,
    notes: null,
    is_active: 1,
    created_at: ts(120),
  },
]

// --- Daily check-in ------------------------------------------------------

export let demoCheckin: DailyCheckin = {
  id: 101,
  date: today,
  q1_intention:
    "Finalize the IC hiring rubric with Priya and send to Jordan for sign-off. That's the one thing that unblocks the full loop.",
  q2_blocker:
    '2pm prod deploy — the API gateway change is staging-tested but I want to be available, not in a meeting.',
  q3_anchors:
    "Morning run done. Family dinner at 7. Priya's rubric review at 10.",
  ai_brief: null,
  completed_at: null,
  created_at: ts(),
}

// --- Distractions --------------------------------------------------------

export let demoDistractions: DistractionEntry[] = [
  {
    id: 101,
    date: daysAgo(0),
    time_logged: ts(0),
    type: 'escalation',
    description: 'Auth service CPU spike — customers reporting 401s',
    estimated_minutes: 45,
    was_necessary: 1,
    priority_displaced: null,
    created_at: ts(0),
  },
  {
    id: 102,
    date: daysAgo(1),
    time_logged: ts(1),
    type: 'meeting_request',
    description: 'Exec team asked for 30-min Q2 status sync with 2hr notice',
    estimated_minutes: 30,
    was_necessary: 1,
    priority_displaced: null,
    created_at: ts(1),
  },
  {
    id: 103,
    date: daysAgo(2),
    time_logged: ts(2),
    type: 'fire_drill',
    description: 'Deploy pipeline broken mid-release — CI config merge conflict',
    estimated_minutes: 60,
    was_necessary: 1,
    priority_displaced: null,
    created_at: ts(2),
  },
  {
    id: 104,
    date: daysAgo(3),
    time_logged: ts(3),
    type: 'context_switch',
    description:
      'Pulled into PM debate on feature scope — should have been async',
    estimated_minutes: 30,
    was_necessary: 0,
    priority_displaced: null,
    created_at: ts(3),
  },
  {
    id: 105,
    date: daysAgo(4),
    time_logged: ts(4),
    type: 'meeting_request',
    description: 'Candidate intro call scheduled without checking my calendar',
    estimated_minutes: 45,
    was_necessary: 1,
    priority_displaced: null,
    created_at: ts(4),
  },
  {
    id: 106,
    date: daysAgo(5),
    time_logged: ts(5),
    type: 'escalation',
    description:
      'Prod alert: elevated 5xx rate on checkout — turned out to be a bad deploy from another team',
    estimated_minutes: 30,
    was_necessary: 0,
    priority_displaced: null,
    created_at: ts(5),
  },
  {
    id: 107,
    date: daysAgo(7),
    time_logged: ts(7),
    type: 'admin',
    description: 'Expense reports piling up — finance deadline surprise',
    estimated_minutes: 30,
    was_necessary: 1,
    priority_displaced: null,
    created_at: ts(7),
  },
  {
    id: 108,
    date: daysAgo(9),
    time_logged: ts(9),
    type: 'fire_drill',
    description:
      'Security team flagged dependency vulnerability, needed immediate triage',
    estimated_minutes: 45,
    was_necessary: 1,
    priority_displaced: null,
    created_at: ts(9),
  },
]

export let demoDistractionsReport: DistractionReport = {
  week_start: daysAgo(7),
  week_end: today,
  total_minutes: 240,
  total_count: 5,
  by_type: [
    { type: 'escalation', total_minutes: 75, count: 2 },
    { type: 'fire_drill', total_minutes: 105, count: 2 },
    { type: 'meeting_request', total_minutes: 45, count: 1 },
    { type: 'admin', total_minutes: 0, count: 0 },
    { type: 'context_switch', total_minutes: 0, count: 0 },
    { type: 'other', total_minutes: 0, count: 0 },
  ],
}

// --- Delegation ----------------------------------------------------------

export let demoDelegation: DelegationItem[] = [
  {
    id: 101,
    title: 'Own the IC hiring loop for Backend IC role',
    delegated_to: 'Priya S.',
    context: null,
    expected_by: daysAgo(-14),
    status: 'active',
    check_in_frequency: 'Every 3 days',
    last_checked_in: daysAgo(2),
    outcome_notes: null,
    linked_goal_id: 102,
    created_at: ts(21),
    updated_at: ts(2),
  },
  {
    id: 102,
    title: 'Coordinate Q2 release notes and changelog',
    delegated_to: 'Marcus T.',
    context: null,
    expected_by: daysAgo(-7),
    status: 'active',
    check_in_frequency: 'Weekly',
    last_checked_in: daysAgo(4),
    outcome_notes: null,
    linked_goal_id: null,
    created_at: ts(14),
    updated_at: ts(4),
  },
  {
    id: 103,
    title: 'Draft engineering blog post on observability',
    delegated_to: 'Wei L.',
    context:
      'First draft due end of month. Audience: engineering leaders at mid-stage startups.',
    expected_by: null,
    status: 'checking_in',
    check_in_frequency: 'Weekly',
    last_checked_in: daysAgo(1),
    outcome_notes: null,
    linked_goal_id: null,
    created_at: ts(10),
    updated_at: ts(1),
  },
  {
    id: 104,
    title: 'Set up PagerDuty rotation for Q2 on-call',
    delegated_to: 'Sam K.',
    context: null,
    expected_by: null,
    status: 'complete',
    check_in_frequency: null,
    last_checked_in: daysAgo(5),
    outcome_notes: 'Done. Rotation covers 5 engineers across time zones.',
    linked_goal_id: null,
    created_at: ts(30),
    updated_at: ts(5),
  },
  {
    id: 105,
    title: 'Migrate CI pipeline to GitHub Actions',
    delegated_to: 'Dev Infra team',
    context: 'Current CircleCI contract is up June 1. Hard deadline.',
    expected_by: daysAgo(-18),
    status: 'active',
    check_in_frequency: null,
    last_checked_in: null,
    outcome_notes: null,
    linked_goal_id: 107,
    created_at: ts(28),
    updated_at: ts(7),
  },
]

// --- Energy windows ------------------------------------------------------

export let demoEnergyWindows: EnergyWindow[] = [
  {
    id: 101,
    label: 'Deep Work',
    energy_type: 'deep_work',
    days: ['mon', 'tue', 'thu'],
    start_time: '09:00',
    end_time: '11:30',
    is_active: 1,
    created_at: ts(60),
  },
  {
    id: 102,
    label: 'Admin & Email',
    energy_type: 'admin',
    days: ['mon', 'tue', 'wed', 'thu', 'fri'],
    start_time: '12:00',
    end_time: '13:00',
    is_active: 1,
    created_at: ts(60),
  },
  {
    id: 103,
    label: 'Team Meetings',
    energy_type: 'meetings',
    days: ['mon', 'wed', 'fri'],
    start_time: '14:00',
    end_time: '16:00',
    is_active: 1,
    created_at: ts(60),
  },
  {
    id: 104,
    label: 'Creative & Strategy',
    energy_type: 'creative',
    days: ['wed'],
    start_time: '09:00',
    end_time: '11:00',
    is_active: 1,
    created_at: ts(60),
  },
]

// --- Insights ------------------------------------------------------------

export let demoInsights: Insight[] = [
  {
    id: 101,
    book_slug: 'elegant-puzzle',
    book_title: 'An Elegant Puzzle',
    concept_name: 'Organizational Debt',
    body:
      'Like technical debt, organizational debt accumulates when you make expedient structural decisions instead of correct ones. A team organized around the person you have rather than the work you need to do builds fragility into your structure. Org debt is harder to see than code debt — it hides in slow decisions, unclear ownership, and talented people who are quietly underutilized.',
    prompt_question:
      'Where has your org structure been shaped by people rather than by the work? What would you restructure if you were starting fresh today?',
    tags: ['org-design', 'leadership', 'technical-debt'],
    created_at: ts(12),
  },
  {
    id: 102,
    book_slug: 'elegant-puzzle',
    book_title: 'An Elegant Puzzle',
    concept_name: 'Sizing and Staffing Teams',
    body:
      'Teams have an effective size range. Below 4, teams lack redundancy and specialization. Above 8, communication overhead compounds and ownership diffuses. The right size depends on the scope of work, not on headcount targets from above. Growing a team beyond its effective size without splitting it is a form of organizational debt.',
    prompt_question:
      "Is your team at the right size for the work you're asking it to do? What problems would you solve if you could restructure tomorrow?",
    tags: ['team-design', 'staffing', 'leadership'],
    created_at: ts(10),
  },
  {
    id: 103,
    book_slug: 'elegant-puzzle',
    book_title: 'An Elegant Puzzle',
    concept_name: 'Succession and Role Investment',
    body:
      'The best way to scale your impact as a manager is to make yourself unnecessary for the current role so you can take on the next one. This means investing deeply in your successor — not because you are leaving, but because a team that can operate without you is a team that can absorb growth, survive your absence, and attract more ownership from its members.',
    prompt_question:
      'If you stepped away for two weeks today, what would break? Who on your team is closest to being able to own your most critical responsibilities?',
    tags: ['succession', 'delegation', 'growth', 'scaling'],
    created_at: ts(8),
  },
]

export let demoTodayInsight: TodayInsight = {
  ...demoInsights[0]!,
  daily_id: 101,
  surfaced_on: today,
  dismissed: false,
  user_response: null,
}

// --- Share tokens --------------------------------------------------------

export let demoShareTokens: ShareToken[] = [
  {
    id: 101,
    label: 'Jordan Lee — VP of Product',
    created_at: ts(14),
    expires_at: null,
    last_accessed_at: ts(2),
    is_active: 1,
  },
  {
    id: 102,
    label: 'Board Prep Deck Q1',
    created_at: ts(90),
    expires_at: daysAgo(30),
    last_accessed_at: ts(45),
    is_active: 0,
  },
]

// --- Review periods ------------------------------------------------------

export let demoReviewPeriods: ReviewPeriod[] = [
  {
    id: 101,
    label: 'Q1 2025',
    start_date: '2025-01-01',
    end_date: '2025-03-31',
    generated_narrative:
      "Q1 closed as the strongest quarter the team has had since I took over. We shipped 4 of 5 planned features on schedule — the fifth, the deploy-time reduction, slipped to Q2 because the CI rework took longer than scoped. P1 incident count dropped from 18 in Q4 to 12 in Q1, a 33% improvement, with the biggest gain coming from the new on-call rotation Sam built out in February.\n\nThe team itself is in the best shape it has been in. Trust scores in the quarterly pulse are up across the board, and the cross-team retro feedback was uncharacteristically specific and positive. I credit the shift to running every 1:1 with the trust check-in I picked up from Lencioni — small change, outsized return. Hiring also moved: the first senior IC, Priya, signed her offer in mid-March and started ramping on the IC hiring loop within two weeks.\n\nMisses are honest. Deploy-time work slipped, the engineering blog cadence I wanted to set never materialized, and I spent more time in PM scope debates than I should have — that shows up in the distraction log. Q2 corrections: protect deep-work windows hard, keep the gateway milestone as the single load-bearing priority, and finish the second IC hire before the end of June.",
    generated_at: ts(14),
    created_at: ts(120),
  },
  {
    id: 102,
    label: 'Q2 2025 (In Progress)',
    start_date: '2025-04-01',
    end_date: '2025-06-30',
    generated_narrative: null,
    generated_at: null,
    created_at: ts(30),
  },
]
