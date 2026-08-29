# TaiyariBook — Technical & Product Audit of the Web Application

Audit date: 2026-08-29. Scope: the repository at `/Users/altaf/Documents/amu/Taiyarii` as the source of truth.
Every claim below was verified against source files. Where something could not be verified from the repo alone
(because it lives in the running Supabase project rather than in a migration), it is explicitly marked
**[UNVERIFIED — confirm against live DB]**.

---

## A. Current architecture summary

TaiyariBook is a Next.js 15.1.7 App Router application on React 19, TypeScript 5.7 (strict), Tailwind 3.4,
talking directly to a hosted Supabase project (`fgeynvegdligvuqwprks`). Roughly 35,000 lines across 39 route
files, 96 components, and 6 SQL migrations.

The defining architectural fact, and the one that matters most for mobile: **there is no application server.**
There is no `app/api/` directory, no route handlers, no Server Actions, and no Postgres RPCs. Every screen is a
Client Component that calls `supabase-js` from the browser and renders the result. The only server-side code in
the entire product is `middleware.ts`, and it does nothing but refresh the auth cookie and perform three
redirect checks.

```
Browser (React 19, all "use client")
  │
  ├── lib/supabase/client.ts  → createBrowserClient (singleton)  ──┐
  │                                                                │  PostgREST + GoTrue + Storage
  ├── middleware.ts → createServerClient (cookie refresh + redirects)
  │                                                                │
  └── lib/context/AuthContext.tsx (session, profile, isAdmin)  ────┘
                                                                   ↓
                                              Supabase (Postgres + RLS + Storage)
```

This has one large upside and one large downside. The upside is that **the mobile app can reuse the backend
wholesale** — there is no server-side business logic to duplicate, because there isn't any. The downside is
that **RLS is the entire security model**, and as documented in §A.6 it is not currently strong enough to be
the only line of defence.

### A.1 Rendering model

Of the 39 route files, 35 are `'use client'`. The four exceptions are the static exam landing pages
(`app/exams/{upsc,neet,ssc,cuet}/page.tsx`), which are Server Components that export `metadata` and then
immediately render a client container. `app/exams/[slug]/page.tsx` is fully client-side and exports no metadata.

Consequences: article and form detail pages (`current-affairs/[slug]`, `live-forms/[slug]`) render nothing for
crawlers; every list screen shows a spinner before its first paint; and the Supabase anon key plus all query
logic ship to the browser.

Four pages wrap themselves in `<Suspense>` purely to satisfy `useSearchParams()` — a Next.js constraint that
disappears entirely under Expo Router.

### A.2 Routes and navigation

Public: `/`, `/about`, `/exams`, `/exams/[slug]`, `/exams/{upsc,neet,ssc,cuet}`, `/pyqs`, `/pyqs/practice`,
`/mock-tests`, `/mock-tests/[testId]`, `/mock-tests/[testId]/attempt`,
`/mock-tests/[testId]/result/[attemptId]`, `/current-affairs`, `/current-affairs/[slug]`,
`/current-affairs/quiz`, `/live-forms`, `/live-forms/[slug]`, `/study-material`, `/support`,
`/auth/login`, `/auth/signup`.

Guarded by `middleware.ts`: `/dashboard*`, `/bookmarks*` (require a session), `/admin*` (require a session
*and* an admin check).

A precision worth recording, because it changes where the fix goes: the matcher at `middleware.ts:91-102` is a
single catch-all regex that excludes only `_next/*`, `favicon.ico`, and image extensions. It therefore matches
**every** route, including `/mock-tests/**` and `/pyqs/**` — so the middleware runs there and pays a
`supabase.auth.getUser()` round-trip on each one. What is missing is any path check in the function *body*:
lines 57 (`/admin`) and 80 (`/dashboard` / `/bookmarks`) are the only ones, and everything else falls through
to `return response` at line 88. The content is ungated, but the gap is in the body, not the matcher.

Two navigation surfaces exist: `components/layout/Header.tsx` (1050 lines — a mega-menu with five dropdown
groups and a separate mobile drawer) and `components/layout/MobileNav.tsx` (a five-item fixed bottom tab bar:
Home, Exams, Tests, Current, Dashboard, already handling `env(safe-area-inset-bottom)` and hiding itself on
`/attempt`).

Three route gaps worth recording:

- **`/auth/callback` does not exist.** `AuthContext.loginWithGoogle` sets
  `redirectTo: ${window.location.origin}/auth/callback`, but there is no such route. Google sign-in is
  currently broken on web.
- The mock-test catalog links straight to `/mock-tests/{id}/attempt`, bypassing the instructions page, so the
  consent checkbox and language selector on `/mock-tests/[testId]` are unreachable from the main entry point.
- The result page resolves the test by `id` only, with no slug fallback, so a result reached via a slug URL
  renders "Scorecard Not Found".

### A.3 Design system

Tokens live in two places that disagree with each other.

`tailwind.config.ts` defines three colour scales — `brand` (indigo 50–950, primary `#4f46e5`), `navy`
(800/900/950 slate-dark), `saffron` (amber 50–900, accent `#f59e0b`) — plus two custom shadows (`xs`, `2xs`)
and `fontFamily.sans = ["var(--font-inter)", "system-ui", "sans-serif"]`.

`app/globals.css` defines a parallel set of CSS custom properties (`--color-primary`, `--color-accent`,
`--color-live: #e11d48`, `--color-surface`, `--color-background: #f8fafc`, `--color-foreground: #0f172a`,
`--color-muted`, `--color-border`), two surface treatments (`.glass-card` with `backdrop-filter: blur(12px)`,
`.clay-card` with a layered shadow and a `translateY(-2px)` hover lift), five CBT question-palette classes
(not-visited `#f1f5f9`, not-answered `#ef4444`, answered `#10b981`, marked `#8b5cf6`, answered-and-marked
`#8b5cf6` with a `::after` green dot), and a shimmer skeleton keyframe.

**`var(--font-inter)` is never defined.** There is no `next/font` import anywhere in the repo, so the
`font-sans` utility falls through to `system-ui`, and `globals.css` separately sets `body` to a
`-apple-system / Segoe UI / Roboto` stack. The product's real typeface today is the platform system font, not
Inter. This is worth knowing before anyone "matches the web fonts" on mobile.

`darkMode: 'class'` is configured but no dark-mode toggle or `dark:` variant exists in the codebase. Dark mode
is unimplemented.

### A.4 Database schema

25 tables are created across 6 migrations. The core graph:

```
exam_categories ─< exams ─< pyq_papers
                     │   ├─< mock_tests ─< mock_test_questions >─ questions ─< question_options
                     │   ├─< study_materials                          │
                     │   ├─< exam_updates                             │
                     │   ├─< exam_qualifying_cutoffs                  │
                     │   └─< exam_admission_cutoffs                   │
subjects ─< topics ──────────────────────────────────────────────────┘
auth.users ─1:1─ profiles ─< test_attempts ─< test_answers
                     ├─< bookmarks (polymorphic: content_type + content_id, no FK)
                     ├─< user_performance_summary (1:1)
                     ├─< support_requests
                     └─< question_reports
current_affairs_categories ─< current_affairs
current_affairs_quizzes ─< current_affairs_quiz_questions >─ questions
live_forms (standalone)
```

Indexing is genuinely good — 27 indexes including a GIN full-text index on `questions.question_text`, partial
indexes on `mock_tests(exam_id) WHERE status='published'` and `questions(exam_id, year) WHERE is_pyq`, and
composite indexes on the hot paths. This is better than typical for a project at this stage.

**Schema drift is the significant problem.** Five tables are queried by application code but created by no
migration in the repo:

| Table | Code references | DDL in repo |
|---|---|---|
| `practice_sets` | 10 | none |
| `current_affairs_days` | 7 | none |
| `practice_set_questions` | 6 | none |
| `support_tickets` | 1 | none |
| `exam_subjects` | 1 (+ seeded and policied by 3 migrations) | none |

The migrations are also not runnable in order: `20260826_admin_rls_security.sql` creates a policy on
`public.exam_subjects`, and `20260828_create_exam_cutoffs_and_updates.sql` runs `UPDATE public.exam_updates`,
but both tables are created later (or never). These were clearly applied by hand through the Supabase SQL
editor. **The migration directory does not reproduce the live database**, which means nobody can stand up a
staging environment, and the mobile team has no trustworthy schema reference.

Two further schema/type mismatches:

- `lib/types.ts` `PYQPaper` declares `pdf_url`, `sub_exam`, `paper_type`, `subject`, `is_verified`,
  `question_count`, `source` — none of which exist on `public.pyq_papers`. The PYQ library reads
  `paper.pdf_url`, gets `undefined`, and falls back to a hardcoded W3C `dummy.pdf` for **every** paper. The
  real columns (`pdf_storage_path`, `storage_bucket`) are never consumed. PYQ PDFs do not work today.
- `question_options` has no `is_correct` column, but `app/admin/current-affairs/page.tsx:539-542` inserts one.
  PostgREST rejects unknown columns, so the Current Affairs quiz builder's option insert fails — after the
  parent `questions` rows have already been committed, leaving orphans.

### A.5 Authentication and authorization

Email/password and Google OAuth via Supabase GoTrue, session held in cookies by `@supabase/ssr`, wrapped in
`lib/context/AuthContext.tsx`. `middleware.ts` refreshes the session on every matched request.

Authorization is `profiles.role` (`'user' | 'admin' | 'moderator'`), checked three ways that do not agree:

1. `public.is_admin(uuid)` — a `STABLE SECURITY DEFINER` function reading `profiles.role = 'admin'`. This is
   the correct one, and it backs all the hardened RLS policies.
2. `middleware.ts`: `profile?.role === 'admin' || user.email?.includes('admin')`.
3. `AuthContext.tsx:254`: `profile?.role === 'admin' || user?.email?.includes('admin')`.

The `email.includes('admin')` fallback in (2) and (3) means any account whose address merely contains the
substring — `notadmin@x.com`, `sysadmin.fan@gmail.com` — passes both the middleware gate and the UI gate. It
does not by itself grant database write access, because RLS uses (1). It does grant access to the admin UI
shell and every admin screen's read queries.

`app/admin/layout.tsx` performs no server-side check at all; it renders a denial card when `!isAdmin`. The
denial card includes a one-click **"Authenticate with Admin Demo"** button, and
`AuthContext.tsx:25-34` ships working credentials in the client bundle:

```ts
export const DEMO_CREDENTIALS = {
  admin: { email: 'admin@taiyaribook.com', password: 'Admin@Taiyari2026!' },
  user:  { email: 'aspirant@taiyaribook.com', password: 'Aspirant@Taiyari2026!' },
};
```

The comment above it reads "Real development credentials configured on Supabase Auth." Anyone who opens
`/admin` on the deployed site is one click from full CMS access with a genuine admin session — and that
session *does* satisfy `is_admin()`, so it carries real database write privileges.

`profiles` has only two policies — `FOR SELECT USING (auth.uid() = id)` and
`FOR UPDATE USING (auth.uid() = id)`. There is **no INSERT policy and no `handle_new_user` trigger in the
repo**, yet the app depends on profile rows existing. Either a trigger exists in the live project
**[UNVERIFIED — confirm against live DB]**, or `AuthContext.fetchProfile`'s `upsert` is silently failing and
new users are running on an in-memory profile that is never persisted. Both possibilities need checking.

### A.6 Row Level Security — the central risk

RLS is enabled on all 25 tables. `20260826_admin_rls_security.sql` did a careful job hardening **content**
tables: it dropped the original `USING (true)` policies and replaced them with
`FOR ALL TO authenticated USING (is_admin(auth.uid())) WITH CHECK (is_admin(auth.uid()))`. That work is sound.

It did not touch the **user-data** tables, which still carry the permissive policies from the initial
migration:

```sql
-- 20260826_init_taiyaribook.sql, lines 401-409
CREATE POLICY "Users read own test_attempts"   ON test_attempts FOR SELECT USING (auth.uid() = user_id OR auth.uid() IS NULL);
CREATE POLICY "Users insert own test_attempts" ON test_attempts FOR INSERT WITH CHECK (true);
CREATE POLICY "Users update own test_attempts" ON test_attempts FOR UPDATE USING (true);
CREATE POLICY "Users manage test_answers"      ON test_answers  FOR ALL    USING (true);
CREATE POLICY "Users manage bookmarks"         ON bookmarks     FOR ALL    USING (auth.uid() = user_id OR auth.uid() IS NULL);
CREATE POLICY "Users read own performance_summary" ON user_performance_summary FOR ALL USING (auth.uid() = user_id OR auth.uid() IS NULL);
CREATE POLICY "Users read own support_requests"    ON support_requests FOR SELECT USING (true);
CREATE POLICY "Users manage own question_reports"  ON question_reports FOR ALL USING (auth.uid() = user_id OR auth.uid() IS NULL);
```

Read precisely, with nothing but the public anon key:

- `FOR ALL USING (true)` on `test_answers` — anyone can read, modify, or **delete every answer row in the
  system**.
- `FOR UPDATE USING (true)` on `test_attempts` — anyone can rewrite anyone's score.
- `OR auth.uid() IS NULL` inverts the intent of the remaining policies. It was presumably meant to support
  guest usage, but on an anonymous request `auth.uid()` *is* null, so the clause is always true and the
  policy grants unrestricted access. On `user_performance_summary` and `bookmarks` the policy is `FOR ALL`, so
  that is anonymous read **and write**.
- `support_requests` SELECT `USING (true)` exposes the name, email, and message of every person who has ever
  contacted support. That is a PII disclosure.

The most severe item is subtler. `profiles` has:

```sql
CREATE POLICY "Users update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);
```

No `WITH CHECK`, and no column restriction. A signed-in user can therefore run
`supabase.from('profiles').update({ role: 'admin' }).eq('id', myOwnId)` and it will succeed — the row is
theirs, so `USING` passes, and there is nothing to stop them changing `role`. `is_admin()` then returns true
and they hold genuine write access to the entire question bank, mock tests, live forms, and study materials.
`AuthContext.updateProfile()` already exposes exactly this call to the client. **This is a self-service
privilege escalation to full CMS admin, and it is the single most urgent finding in this audit.**

Separately, `questions` is `FOR SELECT USING (true)`, so `correct_option` and `explanation` are readable by
anyone, authenticated or not, for the entire bank. See §A.9.

### A.7 Storage

Three buckets, all created with `public = true`: `documents` (50 MB, PDF/DOC/DOCX), `question-assets` (10 MB,
images), `public-assets` (5 MB, images).

Admin write policies exist for `documents` and `question-assets`, gated on `is_admin()`. **`public-assets` has
no write policy at all** — nobody can upload to it.

Only one page touches Storage: `app/admin/study-material/page.tsx`, uploading to
`documents/study-materials/{timestamp}-{slug}.{ext}` and reading back with `getPublicUrl`.
**`createSignedUrl` appears nowhere in the repository.** Because the buckets are public, every uploaded PDF is
served from a permanent, unauthenticated, guessable URL. There is no way to gate any document today, which
forecloses paid content until it changes.

The upload error path swallows failures — `if (uploadError) { console.warn(...) }` and then continues to
derive and persist the public URL — so a failed upload still writes a `study_materials` row pointing at an
object that does not exist.

### A.8 Data fetching and caching

There is no data-fetching library. No React Query, no SWR, no `fetch` caching, no Supabase Realtime
subscriptions. Every screen is `useState` + `useEffect` + `Promise.all`, refetching from scratch on every
mount. There is no request deduplication, no background refresh, no stale-while-revalidate, and no
error-retry anywhere.

Error handling is largely absent: most call sites destructure `{ data }` and discard `error`. Because
supabase-js returns errors rather than throwing, the surrounding `try/catch` blocks never fire, and a failed
query renders as an empty state indistinguishable from "no content". Several writes — the `test_answers`
insert at submit, the PYQ-drill attempt insert, bookmark toggles — never check their result at all.

**Pagination effectively does not exist.** Exactly one query in the codebase uses `.range()`
(`app/pyqs/page.tsx`, the interactive PYQ tab, `PAGE_SIZE = 12`). Everything else fetches whole tables and
filters in JavaScript. The worst offenders:

| Query | Problem |
|---|---|
| `admin/questions`: `questions` + all options + 3 joins, no limit | Entire question bank per page load |
| `admin/mock-tests`: `mock_tests` + `mock_test_questions` + full `questions` bodies | Every test with every question body |
| `admin/practice-sets`: same shape via `practice_set_questions` | Same |
| `pyqs`: `pyq_papers` + `exams`, no limit | Whole table; the parent exam row is re-serialised per paper |
| `pyqs/practice`: entire `topics` table | Filtered client-side by `subject_id` |
| `admin/page.tsx`: 8× `select('id', { count: 'exact' })` | Missing `{ head: true }`, so every id row is transferred just to render a count |

These are survivable at seed-data volume and become unusable at 10,000 questions. On a mid-range Android
phone over 4G they will be the difference between a usable app and an abandoned one.

### A.9 Assessment integrity

This deserves its own section because it affects the product's credibility, not just its security posture.

**The answer key is shipped to the client before the first question is answered.** Four call sites select
`questions(*)` — which includes `correct_option` and `explanation` — at load time:
`mock-tests/[testId]/attempt` (both the main query and the 10-question fallback), the `pyqs` interactive tab,
and `pyqs/practice`. Backed by `FOR SELECT USING (true)` on `questions`, the whole bank is also directly
readable by anyone with the anon key, which is hardcoded as a literal fallback in both
`lib/supabase/client.ts` and `middleware.ts`.

**All grading happens in the browser.** `lib/utils/analytics.ts` → `evaluateTestSubmission()` computes score,
accuracy, and section scores client-side, and the result is inserted straight into `test_attempts`. Combined
with `FOR UPDATE USING (true)`, any score is postable and any score is editable afterwards.

**Percentile and rank are fabricated.** No cohort data is consulted:

```ts
const percentile = Math.min(99.8, Math.max(25.0, Number((percentage * 0.95 + accuracy * 0.15).toFixed(1))));
const rankEstimate = Math.max(1, Math.round(1500 * (1 - percentile / 100)));
```

`1500` is a hardcoded phantom cohort. Two students with the same score always receive the same "All India
Rank". This is presented to students as a real ranking.

**The timer can be paused indefinitely.** `remainingSeconds` is persisted to `localStorage` as a raw
countdown rather than an absolute deadline, so closing the tab stops the clock. Reopening resumes exactly
where it stopped.

**Time-expiry auto-submit scores zero.** The countdown `useEffect` has dependencies `[loading, test]`, so the
`handleAutoSubmit` it captures is from the render just after loading finished — when `answers` was still the
empty initial map. Any candidate who lets the clock run out is recorded with `score: 0`, `accuracy: 0`,
`time_taken_seconds: 0`, and all answers null. This is a live data-corruption bug, not a theoretical one.

### A.10 Progress tracking and analytics

`user_performance_summary` exists, has RLS, and is **never read or written by any application code**. The
dashboard instead pulls the last 10 attempts plus all of their answers (roughly 1,000 rows with full question,
subject, and topic objects embedded) and aggregates in the browser. Every "total" and "overall" figure on the
dashboard is therefore a last-10-attempts figure mislabelled as lifetime.

When aggregation yields nothing, the dashboard substitutes **hardcoded fake statistics** — accuracy 74,
average score 145, best 162, 100 questions attempted, 65 PYQs, a four-point score trend, and four named
subject accuracies — that are visually indistinguishable from real data. `{profile?.streak_count || 5}`
displays a five-day streak to brand-new users.

Streaks are a client-side read-modify-write in `AuthContext.incrementStreak()`: it computes
`streak_count + 1` in the browser and PATCHes it. It uses `toISOString()` (UTC), so for Indian users the
"day" boundary is 05:30 local. It never resets on a missed day, so it is a distinct-active-days counter, not
a streak.

There is **no product analytics of any kind** — no GA, PostHog, Mixpanel, Amplitude, or Sentry; no `track()`,
no crash reporting. `lib/utils/analytics.ts` is misnamed; it is the scoring engine.

### A.11 Existing mobile behaviour

The web app is responsively designed and mobile-aware: a bottom tab bar with safe-area insets, a mobile
drawer, `min-h-[48px]` touch targets, `-webkit-tap-highlight-color: transparent`, and a mobile question-palette
drawer in the CBT runner. This is a solid basis for the mobile IA — but it is still a website. The CBT runner
in particular assumes a persistent viewport and a foreground tab, which is exactly what a phone does not
guarantee.

### A.12 Known-broken links

Five mock-test UUIDs are hardcoded across the exam landing components. Only two are seeded:

| UUID | Referenced by | Seeded? |
|---|---|---|
| `…555501` | `pyqs/practice` attempt insert, `SSCHero` | **No** |
| `…555504` | NEET hero, NEET CTA, NEET mock tests, `MockTestSection` | Yes |
| `…555505` | NEET mock tests, `MockTestSection` | Yes |
| `…555506` | UPSC hero | **No** |
| `…555507` | CUET hero | **No** |

So the SSC, UPSC, and CUET "Start Test" buttons lead nowhere, and every PYQ practice drill's attempt insert
violates its foreign key — silently, because the result is never checked. No PYQ drill result has ever been
saved.

---

## B. Existing feature inventory

| # | Feature | Where | State |
|---|---|---|---|
| 1 | Home / landing | `app/page.tsx` (703 L) | Working, marketing-heavy |
| 2 | Exam directory | `app/exams`, `app/exams/[slug]` | Working, DB-driven |
| 3 | Bespoke exam hubs (UPSC/NEET/SSC/CUET) | 66 exam-specific components (upsc 19, ssc 19, cuet 17, neet 11) + 13 shared components in `components/exam/` root = 79 total, plus 3 `*Data.ts` files (`ssc`, `neet`, `cuet` — `upsc` has none) | Working; mostly hardcoded editorial content, SEO-oriented |
| 4 | PYQ PDF library | `app/pyqs` | **PDFs broken** (`pdf_url` doesn't exist → dummy PDF for every paper); filters are dead code |
| 5 | PYQ interactive practice | `app/pyqs` interactive tab | Working; only paginated screen; reveals the answer on first tap |
| 6 | PYQ topic drill | `app/pyqs/practice` (834 L) | Working UI; **persists nothing** (FK violation on a non-existent test id) |
| 7 | Mock test catalog | `app/mock-tests` | Working; unbounded fetch; skips the instructions page |
| 8 | Mock test instructions | `app/mock-tests/[testId]` | Working; language selector has no effect downstream |
| 9 | CBT attempt runner | `app/mock-tests/[testId]/attempt` (837 L) | Core asset. Full palette, sections, mark-for-review, timer, localStorage resume. Also the source of the most serious integrity bugs |
| 10 | Result / scorecard | `.../result/[attemptId]` (643 L) | Working; localStorage-first, DB fallback; fabricates percentile/rank/avg-time when reading from DB |
| 11 | Current Affairs hub | `app/current-affairs` (1164 L) | Working; calendar-driven, no pagination; ships Rickroll + dummy-PDF placeholders |
| 12 | CA article detail | `app/current-affairs/[slug]` | Working; `.single()` throws on a bad slug instead of 404 |
| 13 | CA daily quiz | `app/current-affairs/quiz` | Working UI; **persists nothing**; infinitely repeatable; bumps the streak each time |
| 14 | Live Forms | `app/live-forms`, `[slug]` | Working; rich deadline logic; **no reminders of any kind** |
| 15 | Study material | `app/study-material` | Working; iframe PDF; non-atomic download counter |
| 16 | Dashboard | `app/dashboard` (778 L) | Working; recomputes client-side; falls back to fake data |
| 17 | Bookmarks | `app/bookmarks` | Working for 4 of 5 types — **`live_form` bookmarks have no tab and are unreachable** |
| 18 | Support | `app/support` | Working → `support_requests` |
| 19 | Report a form error | `live-forms` modal | **Black hole** — writes to `support_tickets`, which no admin screen reads |
| 20 | Auth | `app/auth/{login,signup}` | Email/password works; **Google OAuth broken** (no `/auth/callback`) |
| 21 | Admin panel | `app/admin/*` (9 pages, ~7,000 L) | Feature-rich CMS: exams, questions, mock tests, practice sets, CA, live forms, study material, support |
| 22 | Bulk import wizard | `app/admin/questions/import` + `lib/utils/bulkImporter.ts` | CSV/JSON only (no Excel); non-atomic; publishes directly to students with no review step |
| 23 | Search | `components/layout/SearchModal.tsx` | Client-side over already-loaded data |
| 24 | Math rendering | `components/ui/MathRenderer.tsx` | KaTeX → `dangerouslySetInnerHTML`; eager 270 KB import |
| 25 | Notifications | — | **Does not exist** |
| 26 | Payments / subscriptions | — | **Does not exist**; no premium concept in the schema |
| 27 | Profile editing UI | — | **Does not exist**; `updateProfile()` exists but no screen calls it for user-facing fields |
| 28 | Product analytics | — | **Does not exist** |

---

## Consolidated risk register

**P0 — blocks a mobile launch**

1. `profiles` UPDATE policy allows self-escalation to `role = 'admin'`.
2. `test_answers` / `test_attempts` policies allow anonymous read, write, and delete of all users' data.
3. Live admin credentials hardcoded in the client bundle, with a one-click login button on the denial screen.
4. `support_requests` readable by everyone (PII).
5. Answer keys publicly readable; grading and scores fully client-controlled.

**P1 — blocks a good mobile launch**

6. Migrations do not reproduce the live schema (5 undocumented tables, unrunnable order).
7. No pagination anywhere; whole-table fetches on nearly every screen.
8. Auto-submit-on-timeout writes a zero score (active data corruption).
9. PYQ PDFs resolve to a dummy file; PYQ drills persist nothing.
10. Storage is public-only, so no document can ever be gated.

**P2 — quality and trust**

11. Fabricated percentile/rank presented as real.
12. Hardcoded fake dashboard statistics shown to new users.
13. `user_performance_summary` unused; dashboard "totals" are last-10 figures.
14. Placeholder content (Rickroll URL, W3C dummy PDF) on production paths.
15. `live_form` bookmarks and `support_tickets` submissions are silently discarded.
16. No analytics or crash reporting, so none of the above is currently observable in production.

---

## Verification record

Every substantive claim in these documents was re-checked against source by an independent pass on 2026-08-29.
Thirty claims were tested; twenty-four were confirmed as written. The corrections below have already been
applied to the documents, and are recorded here so nobody re-derives the original numbers from an older draft.

| Claim | Outcome |
|---|---|
| "69 bespoke exam-hub components" | **Wrong.** Actual: upsc 19, ssc 19, cuet 17, neet 11 = **66** exam-specific, plus 13 shared components in `components/exam/` root = 79 files. Three `*Data.ts` files, not four (`upsc` has none). |
| "`/mock-tests/**` and `/pyqs/**` are not in the middleware matcher" | **Wrong mechanism, right conclusion.** The matcher is a catch-all that matches every route; the missing guard is in the middleware *body*. The content is still ungated, but the fix goes elsewhere. |
| "`deadlineHelper.ts` parses `YYYY-MM-DD` as UTC" | **Misattributed.** Its 17 call sites all pass `TIMESTAMPTZ`. The UTC-midnight parse is on the admin *write* path, `app/admin/live-forms/page.tsx:184-185`, fed by an `<input type="date">`. |
| "The attempt timer's stale closure breaks the countdown" | **Overstated.** The countdown uses a functional updater and is correct. Only the expiry path is stale, which is what produces the score-0 auto-submit. |
| "`exam_subjects` is created by no migration" | **True but understated.** Two seed migrations `INSERT INTO` it and a third creates a policy on it, so **three** migrations fail against a fresh database — a materially worse failure mode than the other four missing tables. |
| "`support_tickets` is a missing table" | **True but understated.** It is a naming mismatch: the schema has `support_requests`, used correctly at five other call sites; one call site writes to the wrong name. |
| "The dashboard shows fabricated stats" | **Understated.** Beyond the six headline numbers, `subjectStats`, `weakTopics`, `strongTopics` and the four-point score chart are all hardcoded, and `streak_count \|\| 5` also misfires for a legitimate streak of 0. |
| "`fetchProfile` self-assigns `role`" | **Understated.** `signupWithEmail` (line 186) does it too, into `auth.users` metadata. And the `email.includes('admin')` check appears three times, not two: `AuthContext:254`, `middleware:51`, `middleware:71`. |
| Percentile formula | Confirmed, and clamped to [25.0, 99.8] — worth knowing, since the clamp is what makes the fabricated number look plausible. |
| `question_options` columns | Confirmed no `is_correct`. Additionally `option_key` is `CHECK IN ('A','B','C','D')` while the attempt page types options as `A`–`E`, so five-option questions cannot be stored. |

Items still marked **[UNVERIFIED — confirm against live DB]** elsewhere in these documents could not be settled
from the repository, because they depend on the running Supabase project rather than on a migration. They are
the first thing to check once staging exists.
