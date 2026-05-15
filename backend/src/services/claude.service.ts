import Anthropic from '@anthropic-ai/sdk'
import { db } from '../db.js'
import { decryptString } from '../auth.js'
import { getConfidentialItems } from '../session-store.js'

type AppUserRow = { claude_api_key_encrypted: string | null }

async function getClient(token: string): Promise<Anthropic | null> {
  const user = db.query('SELECT claude_api_key_encrypted FROM app_user WHERE id = 1').get() as AppUserRow | null
  if (!user?.claude_api_key_encrypted) return null

  // Check there are no confidential items that would leak — always exclude confidential data
  const confidentialItems = getConfidentialItems(token)
  if (confidentialItems.length > 0) {
    // Safe: confidential items are excluded from all Claude calls via buildContext
  }

  const apiKey = await decryptString(user.claude_api_key_encrypted)
  return new Anthropic({ apiKey })
}

type ContextData = {
  profile?: Record<string, unknown>
  northStar?: Record<string, unknown>
  priorities?: Record<string, unknown>[]
  goals?: Record<string, unknown>[]
  nonNegotiables?: Record<string, unknown>[]
  books?: Record<string, unknown>[]
}

function buildContext(data: ContextData, _token: string): string {
  // _token is accepted but confidential items are never fetched here — the firewall is:
  // never include session-store items in Claude context. Period.
  const lines: string[] = ['=== USER CONTEXT ===']

  if (data.profile) {
    const p = data.profile
    if (p['display_name']) lines.push(`Name: ${p['display_name']}`)
    if (p['title']) lines.push(`Title: ${p['title']}`)
    if (p['organization']) lines.push(`Organization: ${p['organization']}`)
    if (p['role_summary']) lines.push(`Role: ${p['role_summary']}`)
    if (p['boss_name']) lines.push(`Manager: ${p['boss_name']} (${p['boss_title'] ?? 'title unknown'})`)
  }

  if (data.northStar) {
    const ns = data.northStar
    if (ns['mission_sentence']) lines.push(`\nMission: ${ns['mission_sentence']}`)
    const priorities = ns['top_priorities']
    if (Array.isArray(priorities) && priorities.length > 0) {
      lines.push('Top priorities: ' + (priorities as string[]).join('; '))
    }
  }

  if (data.priorities && data.priorities.length > 0) {
    lines.push('\nActive priorities:')
    for (const p of data.priorities.filter(p => p['status'] !== 'complete').slice(0, 10)) {
      lines.push(`- [${String(p['horizon'] ?? '').toUpperCase()}] ${p['title']} (${p['status']})`)
    }
  }

  if (data.goals && data.goals.length > 0) {
    lines.push('\nActive goals:')
    for (const g of data.goals.filter(g => g['status'] === 'active').slice(0, 10)) {
      lines.push(`- [${p(g['category'])}] ${g['title']}${g['why'] ? ` — ${g['why']}` : ''}`)
    }
  }

  if (data.nonNegotiables && data.nonNegotiables.length > 0) {
    lines.push('\nNon-negotiables:')
    for (const nn of data.nonNegotiables) {
      lines.push(`- ${nn['title']} (${nn['category']}, ${nn['time_block'] ?? nn['recurrence']})`)
    }
  }

  if (data.books) {
    const reading = data.books.filter(b => b['status'] === 'reading')
    if (reading.length > 0) {
      lines.push('\nCurrently reading: ' + reading.map(b => `${b['title']} by ${b['author']}`).join(', '))
    }
  }

  return lines.join('\n')
}

// Helper to capitalize a value
function p(v: unknown): string {
  if (typeof v !== 'string') return String(v ?? '')
  return v.charAt(0).toUpperCase() + v.slice(1)
}

const SYSTEM_PROMPT = `You are an AI assistant for a leadership clarity tool called Meridian.
You help leaders stay anchored to their mission, priorities, and non-negotiables.
Your tone is direct, clear, and grounded. You don't pad responses.
You respect the user's time. Never add unnecessary disclaimers.
Focus on what's actionable and aligned with the user's stated goals.`

export async function generateMissionSentence(
  context: ContextData,
  token: string
): Promise<string | null> {
  const client = await getClient(token)
  if (!client) return null

  const ctx = buildContext(context, token)
  const message = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 200,
    system: SYSTEM_PROMPT,
    messages: [{
      role: 'user',
      content: `${ctx}\n\nBased on my role, organization, and responsibilities above, write a single mission sentence (1–2 sentences max) that captures what I am ultimately there to do and why it matters. The format is: "I [verb] [what] [for whom/what] by/so that [impact/means]." Return only the mission sentence — no preamble, no explanation.`,
    }],
  })

  const text = message.content.find(b => b.type === 'text')
  return text ? text.text.trim() : null
}

export async function* streamMorningBrief(
  context: ContextData,
  answers: { q1: string; q2: string; q3: string },
  token: string
): AsyncGenerator<string> {
  const client = await getClient(token)
  if (!client) return

  const ctx = buildContext(context, token)
  const prompt = `${ctx}

My morning check-in answers:
1. My one win today: ${answers.q1}
2. What might pull me off course: ${answers.q2}
3. Non-negotiables I'm protecting: ${answers.q3}

Write a morning brief in three short paragraphs (no headers, no bullets):
1. Anchor paragraph: Connect my one win to my mission and top priorities. Make it feel worthwhile.
2. Threat paragraph: Acknowledge the thing that might pull me off course. Name it, frame it, give me one concrete move to stay on track.
3. Commitment paragraph: Reinforce my non-negotiables. Brief, grounded, not preachy.

Keep each paragraph to 2–3 sentences. Total response should be under 200 words.`

  const stream = await client.messages.stream({
    model: 'claude-sonnet-4-6',
    max_tokens: 400,
    system: SYSTEM_PROMPT,
    messages: [{ role: 'user', content: prompt }],
  })

  for await (const chunk of stream) {
    if (chunk.type === 'content_block_delta' && chunk.delta.type === 'text_delta') {
      yield chunk.delta.text
    }
  }
}

export { getClient, buildContext }
