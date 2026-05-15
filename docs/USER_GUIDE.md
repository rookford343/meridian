# Meridian — User Guide

How to use every feature in Meridian.

---

## Navigation

The sidebar on the left has every section. The app starts at Morning Brief each day. Your North Star is the anchor — everything else feeds into it.

---

## North Star

**Path:** `/north-star`

The poster view. This is what you return to when the day has pulled you off course.

**What's on it:**
- Your theme word (large, at the top)
- Your mission sentence
- This quarter's priorities
- Your non-negotiables

**Editing:** Click **Edit** to open the edit modal. You can change your theme word, mission, and priorities. Click **✦ Generate with Claude** to have Claude write a mission sentence from your profile and role — you can accept it as-is or edit it.

**Printing:** Click **Print / PDF**. The sidebar disappears and the poster fills the page. Save as PDF from your browser's print dialog.

**Managing non-negotiables:** The **Manage Non-Negotiables** button takes you to the full non-negotiables editor.

---

## Morning Brief

**Path:** `/checkin`

Three questions to anchor your day. Answer them, then let Claude generate a brief — or skip straight to your North Star.

**Questions:**
1. What's your one non-negotiable win today?
2. What might pull you off course?
3. Which non-negotiables are you protecting today?

**Generate Brief:** Requires a Claude API key (Settings). Claude writes three paragraphs: anchor, threat, and commitment. The brief is saved and shown again if you revisit the page today.

**Skip:** Saves your answers and takes you to North Star without generating a brief.

One check-in per day. Tomorrow the page resets.

---

## Goals

**Path:** `/goals`

Three categories of goals, toggled by tabs: **Work**, **Personal**, and **IDP** (Individual Development Plan).

**Adding a goal:** Click **+ Add goal**. Fill in title, category, and optionally why, success criteria, and target date.

**Status:** Goals cycle through `active → complete → paused → dropped`. Click the status badge to change it.

**Confidential goals:** Check "Mark as confidential" when creating. The goal is never written to the database — it lives in server memory only and is lost on server restart. A lock badge marks it. It never appears in share links or Claude context.

**Book linking:** Link a goal to books you're reading — the connection shows on the book card.

---

## Priorities

**Path:** `/priorities`

Grouped by horizon: **Monthly**, **Quarterly**, **Annual**.

**Adding a priority:** Click **+ Add priority**. Choose the horizon, label the period (e.g., "Q3 2026"), add the title, and set a sort order.

**Status:** `on_track → at_risk → blocked → complete`.

**Boss verification:** When a priority was directed by your manager, click **Verify with boss**. Log the confirmation note (what they said, when). The priority shows a verified badge. This creates a paper trail for performance reviews.

**Confidential priorities:** Same as confidential goals — memory-only, lost on restart.

---

## Non-Negotiables

**Path:** `/non-negotiables`

The things your schedule must protect. Family time, workouts, reading, faith practice, recovery.

**Adding one:** Click **+ Add**. Set the title, category, recurrence (daily, weekdays, weekends, weekly, custom), time block, and minimum duration.

**Custom days:** For "custom" recurrence, pick the specific days.

Non-negotiables appear on your North Star poster and in Claude's context when generating your morning brief.

---

## Books

**Path:** `/books`

A kanban board with three columns: **Want to Read**, **Reading**, **Done**.

**Adding a book:** Click **+ Add book**. Enter title, author, and initial status.

**Moving between columns:** Click the status buttons on the book card (Want → Reading → Done).

**Rating and notes:** Once a book is in Reading or Done, you can add a personal rating (1-5 stars) and notes.

**AI reading plan:** Click **✦ Generate Reading Plan** (requires Claude API key). Claude orders your "Want to Read" list by priority given your active goals, explaining why each book matters now.

**AI recommendations:** Click **✦ Get Recommendations**. Claude suggests 3-5 books you haven't listed yet, matched to your goals and priorities.

---

## Insights

**Path:** `/insights`

One leadership insight per day, drawn from four books: Radical Candor, Multipliers, Leading from the Middle, and Make Your Bed.

Each insight has a **reflection prompt** — a question to sit with. Type your response and save it. Your responses are stored and included in quarterly review generation.

**Dismiss:** If an insight doesn't land today, dismiss it. A new one will surface tomorrow.

**Browse all:** The **All Insights** tab shows the full library with search and filtering by book.

---

## Distractions

**Path:** `/distractions`

Log what pulled you off course. See where time actually went.

**Logging a distraction:** Click **+ Log distraction**. Choose the type, describe what happened, estimate the minutes lost, and optionally mark whether it was necessary and which priority it displaced.

**Types:** Fire Drill, Escalation, Meeting Request, Context Switch, Admin, Other.

**Weekly Report tab:** Shows a bar chart of minutes lost by type for the past 7 days. Total interruptions and total minutes are at the top.

This data also feeds Claude's coaching question and quarterly review analysis.

---

## Delegation

**Path:** `/delegation`

What you've handed off, to whom, and whether you're following up.

**Adding an item:** Click **+ Delegate**. Enter what was delegated, who it went to, an expected completion date, and check-in cadence.

**Status:** `active → checking_in → complete → returned`.

**Check-in:** Click **Checked in** to record that you've touched base today. This updates `last_checked_in`.

**Completing:** Open the edit modal and change status to Complete. Add outcome notes to capture what happened.

**All view:** Toggle to **All** to see completed and returned items as well as active ones.

---

## Energy Windows

**Path:** `/energy`

Block time for the kind of work that requires it. Deep work, admin, meetings, creative, recovery.

**Adding a window:** Click **+ Add window**. Set a label, energy type, start/end time, and which days of the week it applies.

**Day picker:** Click the day letters to toggle each day. The colored circle indicates selected days.

**Types:**
- Deep Work — focused, uninterrupted work requiring high cognitive load
- Admin — email, scheduling, paperwork
- Meetings — available for calls and collaboration
- Creative — writing, design, generative thinking
- Recovery — intentional rest, transition time

---

## Team Sharing

**Path:** `/team`

Generate read-only share links for your team. They see your North Star, active priorities, goals, and books — nothing confidential.

**Creating a link:** Enter a label (who it's for) and click **Create**. The full link appears once — copy it immediately. It's never shown again.

**What your team sees:**
- Your name, title, organization
- Mission sentence and theme word
- Quarterly priorities (with status badges)
- Non-negotiables
- Active goals
- Currently reading books

**What they never see:** Confidential items, distraction logs, delegation items, check-in answers, role summary, boss details.

**Revoking access:** Click **Revoke** next to a token. The link immediately stops working.

---

## Quarterly Review

**Path:** `/review`

Claude synthesizes your quarter into a structured narrative you can bring to your 1:1 or use for self-assessment.

**Creating a period:** Click **+ New Period**. Set a label (e.g., "Q2 2026") and date range.

**Generating the review:** Click **✦ Generate Review** (requires Claude API key). Claude pulls:
- Completed priorities
- Goal status (active and completed)
- Delegation outcomes (completed/returned items since period start)
- Distraction patterns (where time went vs where it should)
- Books finished during the period
- Insight reflections you responded to

The narrative covers: Executive Summary, Priority Outcomes, Goal Progress, Team Impact, Time Patterns, Leadership Growth, and What Changed and Why.

**Exporting:** Click **Export .md** to download the narrative as a Markdown file.

**Regenerating:** Click **↻ Regenerate** to get a fresh narrative. Previous output is overwritten.

---

## Settings

**Path:** `/settings`

**Profile section:** Your name, title, organization, team size, role summary, and manager info. Profile data is used in Claude's context for all AI generation.

**Claude AI section:** Configure your Anthropic API key. The key is validated with a test call before saving and encrypted at rest. Remove it with the **Remove** button.

---

## Keyboard shortcuts

None currently — it's a click-driven UI. Keyboard shortcuts are planned for a future version.

---

## Tips

- **Start every morning at `/checkin`** — three questions, then North Star. The brief is optional but worth it when you have a hard day ahead.
- **Log distractions honestly.** The weekly report is only useful if the data is real. Three minutes to log a fire drill is worth the pattern awareness.
- **Use the quarterly review before your boss does.** Generate it a week before your review cycle closes. It gives you a narrative frame to bring to the conversation rather than reacting to theirs.
- **Non-negotiables on the North Star poster are a signal to your team.** When they can see what you protect, they stop booking over it.
