import { Database } from 'bun:sqlite'
import { join } from 'path'

const dbPath = join(import.meta.dir, '..', '..', '..', 'data', 'meridian.db')
export const db = new Database(dbPath, { create: true })

db.run('PRAGMA foreign_keys = ON')
db.run('PRAGMA journal_mode = WAL')

db.run(`CREATE TABLE IF NOT EXISTS app_user (
  id INTEGER PRIMARY KEY,
  passphrase_hash TEXT NOT NULL,
  claude_api_key_encrypted TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  last_login_at TEXT
)`)

db.run(`CREATE TABLE IF NOT EXISTS profile (
  id INTEGER PRIMARY KEY,
  display_name TEXT NOT NULL DEFAULT '',
  title TEXT NOT NULL DEFAULT '',
  organization TEXT NOT NULL DEFAULT '',
  role_summary TEXT NOT NULL DEFAULT '',
  boss_name TEXT,
  boss_title TEXT,
  team_size INTEGER,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
)`)

db.run(`CREATE TABLE IF NOT EXISTS north_star (
  id INTEGER PRIMARY KEY,
  mission_sentence TEXT NOT NULL DEFAULT '',
  top_priorities TEXT NOT NULL DEFAULT '[]',
  non_negotiables_summary TEXT NOT NULL DEFAULT '',
  theme_word TEXT,
  updated_at TEXT DEFAULT (datetime('now'))
)`)

db.run(`CREATE TABLE IF NOT EXISTS goal (
  id INTEGER PRIMARY KEY,
  category TEXT NOT NULL CHECK(category IN ('work','personal','idp')),
  title TEXT NOT NULL,
  description TEXT,
  why TEXT,
  success_looks_like TEXT,
  target_date TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','paused','complete','dropped')),
  linked_book_ids TEXT NOT NULL DEFAULT '[]',
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
)`)

db.run(`CREATE TABLE IF NOT EXISTS priority (
  id INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  horizon TEXT NOT NULL CHECK(horizon IN ('monthly','quarterly','annual')),
  period_label TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'on_track' CHECK(status IN ('on_track','at_risk','blocked','complete')),
  boss_verified INTEGER NOT NULL DEFAULT 0,
  boss_verified_at TEXT,
  boss_verified_note TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
)`)

db.run(`CREATE TABLE IF NOT EXISTS non_negotiable (
  id INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT NOT NULL CHECK(category IN ('family','health','learning','faith','recovery','other')),
  time_block TEXT,
  recurrence TEXT NOT NULL DEFAULT 'daily' CHECK(recurrence IN ('daily','weekdays','weekends','weekly','custom')),
  custom_days TEXT,
  min_duration_minutes INTEGER,
  notes TEXT,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT DEFAULT (datetime('now'))
)`)

db.run(`CREATE TABLE IF NOT EXISTS book (
  id INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  author TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'want' CHECK(status IN ('want','reading','done')),
  started_at TEXT,
  finished_at TEXT,
  rating INTEGER CHECK(rating BETWEEN 1 AND 5),
  my_notes TEXT,
  linked_goal_ids TEXT NOT NULL DEFAULT '[]',
  ai_recommended INTEGER NOT NULL DEFAULT 0,
  recommendation_reason TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now'))
)`)

db.run(`CREATE TABLE IF NOT EXISTS insight (
  id INTEGER PRIMARY KEY,
  book_slug TEXT NOT NULL,
  book_title TEXT NOT NULL,
  concept_name TEXT NOT NULL,
  body TEXT NOT NULL,
  prompt_question TEXT NOT NULL,
  tags TEXT NOT NULL DEFAULT '[]',
  created_at TEXT DEFAULT (datetime('now'))
)`)

db.run(`CREATE TABLE IF NOT EXISTS daily_insight (
  id INTEGER PRIMARY KEY,
  insight_id INTEGER NOT NULL REFERENCES insight(id),
  surfaced_on TEXT NOT NULL,
  dismissed INTEGER NOT NULL DEFAULT 0,
  user_response TEXT,
  UNIQUE(insight_id, surfaced_on)
)`)

db.run(`CREATE TABLE IF NOT EXISTS share_token (
  id INTEGER PRIMARY KEY,
  token_hash TEXT NOT NULL UNIQUE,
  label TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now')),
  expires_at TEXT,
  last_accessed_at TEXT,
  is_active INTEGER NOT NULL DEFAULT 1
)`)

db.run(`CREATE TABLE IF NOT EXISTS daily_checkin (
  id INTEGER PRIMARY KEY,
  date TEXT NOT NULL UNIQUE,
  q1_intention TEXT NOT NULL DEFAULT '',
  q2_blocker TEXT,
  q3_anchors TEXT,
  ai_brief TEXT,
  completed_at TEXT,
  created_at TEXT DEFAULT (datetime('now'))
)`)

db.run(`CREATE TABLE IF NOT EXISTS distraction_entry (
  id INTEGER PRIMARY KEY,
  date TEXT NOT NULL,
  time_logged TEXT NOT NULL DEFAULT (datetime('now')),
  type TEXT NOT NULL CHECK(type IN ('fire_drill','escalation','meeting_request','context_switch','admin','other')),
  description TEXT NOT NULL,
  estimated_minutes INTEGER NOT NULL,
  was_necessary INTEGER,
  priority_displaced INTEGER REFERENCES priority(id),
  created_at TEXT DEFAULT (datetime('now'))
)`)

db.run(`CREATE TABLE IF NOT EXISTS delegation_item (
  id INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  delegated_to TEXT NOT NULL,
  context TEXT,
  expected_by TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','checking_in','complete','returned')),
  check_in_frequency TEXT,
  last_checked_in TEXT,
  outcome_notes TEXT,
  linked_goal_id INTEGER REFERENCES goal(id),
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
)`)

db.run(`CREATE TABLE IF NOT EXISTS energy_window (
  id INTEGER PRIMARY KEY,
  label TEXT NOT NULL,
  energy_type TEXT NOT NULL CHECK(energy_type IN ('deep_work','admin','meetings','creative','recovery')),
  days TEXT NOT NULL DEFAULT '[]',
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT DEFAULT (datetime('now'))
)`)

db.run(`CREATE TABLE IF NOT EXISTS review_period (
  id INTEGER PRIMARY KEY,
  label TEXT NOT NULL,
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL,
  generated_narrative TEXT,
  generated_at TEXT,
  created_at TEXT DEFAULT (datetime('now'))
)`)

// Seed insights if empty
const insightCount = (db.query('SELECT count(*) as n FROM insight').get() as { n: number }).n
if (insightCount === 0) {
  const insertInsight = db.prepare(
    'INSERT INTO insight (book_slug, book_title, concept_name, body, prompt_question, tags) VALUES (?, ?, ?, ?, ?, ?)'
  )
  const seeds: [string, string, string, string, string, string][] = [
    [
      'radical-candor', 'Radical Candor', 'Care Personally, Challenge Directly',
      'Radical candor is the intersection of caring deeply about the person and challenging them directly. It is not a management style — it is a relationship quality. Without both dimensions, you slide into either ruinous empathy or obnoxious aggression.',
      'Where in your team relationships are you strong on caring but weak on challenging? What one honest conversation are you avoiding?',
      '["feedback","relationships","candor","core-concept"]',
    ],
    [
      'radical-candor', 'Radical Candor', 'Ruinous Empathy',
      'Ruinous empathy happens when you care personally but fail to challenge directly. It feels kind in the moment — you avoid discomfort and spare feelings — but it denies people the feedback they need to grow. The kind thing and the right thing are not the same.',
      'Who on your team are you protecting from hard feedback right now? What is the cost of that protection to them?',
      '["feedback","empathy","avoidance"]',
    ],
    [
      'radical-candor', 'Radical Candor', 'Praise Publicly, Criticize Privately',
      'Public praise reinforces the behavior for the team and honors the individual. Private criticism respects dignity and creates space for an honest conversation without defensiveness. Getting the direction wrong — praising privately or criticizing publicly — undermines both the relationship and the team.',
      'Think of the last piece of feedback you gave. Did you get the public/private direction right? What was the effect?',
      '["feedback","communication","team-dynamics"]',
    ],
    [
      'multipliers', 'Multipliers', 'The Talent Magnet',
      'Multipliers attract the best talent by assuming people around them are smart and will figure it out. They find the right role for each person\'s native genius, and then get out of the way. Diminishers hold tight to their best people, creating bottlenecks and stunting growth.',
      'Who on your team are you holding too tightly? What would a larger playing field look like for them?',
      '["delegation","talent","amplification","trust"]',
    ],
    [
      'multipliers', 'Multipliers', 'The Liberator',
      'Liberators create an intense environment that requires people\'s best thinking and work. They eliminate fear so people can think freely, but they also hold high standards. The combination of safety and intensity is what produces the best outcomes — not one or the other.',
      'On a scale of fear to freedom, where does your team operate? What is one thing you could remove that would free up more of their thinking?',
      '["safety","standards","psychological-safety","intensity"]',
    ],
    [
      'multipliers', 'Multipliers', 'The Debate Maker',
      'Multipliers drive decisions through rigorous debate. They frame the right question, create safe conditions for genuine inquiry, and demand that people engage with the evidence before forming conclusions. Diminishers announce decisions before the debate — or skip the debate entirely.',
      'What is a decision you made recently that would have benefited from more debate? How could you reopen it?',
      '["decisions","debate","inquiry","team-thinking"]',
    ],
    [
      'leading-from-the-middle', 'Leading from the Middle', 'The Translate-and-Buffer Role',
      'Middle leaders must translate executive strategy into team-level action AND buffer their teams from organizational noise. Both directions require active work — you are neither a passive messenger nor a shield that hides reality. Getting either direction wrong costs the team clarity or trust.',
      'What organizational noise are you currently letting through that you should be filtering? What strategy are you failing to translate into clear team action?',
      '["communication","middle-leadership","strategy","protection"]',
    ],
    [
      'leading-from-the-middle', 'Leading from the Middle', 'Managing Up with Credibility',
      'Leading up means making your boss\'s job easier by anticipating their needs, delivering complete information, and flagging problems early. Credibility is built by being reliably accurate — not by being relentlessly positive. The leader who only delivers good news eventually delivers nothing useful.',
      'How often do you bring your boss a problem you have not yet attempted to solve? What would it look like to lead up more proactively?',
      '["managing-up","credibility","communication","trust"]',
    ],
    [
      'leading-from-the-middle', 'Leading from the Middle', 'Peer Influence Without Authority',
      'Cross-functional influence requires building relationships before you need them. Leaders who only reach out when they need something are transactional — and people treat them that way. Investing in peer relationships in slack time pays dividends when you need alignment quickly.',
      'Which peer relationship — someone you need to influence but have no authority over — are you underinvesting in right now?',
      '["influence","peers","relationships","cross-functional"]',
    ],
    [
      'make-your-bed', 'Make Your Bed', 'Start with a Task You Can Win',
      'Making your bed each morning is not about cleanliness — it is about establishing a chain of small victories that compound across the day. Leaders with ADD benefit most from this pattern because it creates momentum before the day\'s chaos begins. A completed task, however small, is evidence that you can finish things.',
      'What is the equivalent of making your bed in your workday — a small, completable act that sets the tone before the fires start?',
      '["discipline","habits","momentum","ADD","morning-routine"]',
    ],
    [
      'make-your-bed', 'Make Your Bed', 'Find Someone to Help You Through the Dark',
      'When things are hardest, the temptation is to isolate. Admiral McRaven\'s training showed that the people who made it through the most brutal conditions were those who leaned on each other. Isolation compounds difficulty. Connection is a force multiplier for resilience.',
      'Who in your professional life do you go to when things are hardest? When did you last proactively reach out to them?',
      '["resilience","community","leadership","support"]',
    ],
    [
      'make-your-bed', 'Make Your Bed', 'Never Ring the Bell',
      'The bell in SEAL training represents quitting — it is always there, always available, and always easier than continuing. Every leader has their version of the bell: the meeting they cancel, the hard conversation they defer, the initiative they abandon at the first sign of resistance. Deciding in advance not to ring the bell is what keeps you in the fight.',
      'What is your current bell — the thing you are most tempted to quit or defer? What would it cost your team if you rang it?',
      '["resilience","persistence","leadership","grit"]',
    ],
  ]
  for (const seed of seeds) {
    insertInsight.run(...seed)
  }
}
