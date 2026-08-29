# TaiyariBook — MOBILE DEVELOPMENT BLUEPRINT

Single source of truth for building the TaiyariBook mobile application.
Version 1.0 · 2026-08-29 · **Status: awaiting approval. No implementation has begun.**

Companion documents: [`01-audit.md`](01-audit.md) (current architecture, feature inventory) ·
[`02-feature-mapping.md`](02-feature-mapping.md) (WEB→MOBILE mapping, what not to copy) ·
[`03-mobile-architecture.md`](03-mobile-architecture.md) (architecture, folders, navigation, design system,
data, auth, offline, push, performance, security, platforms) ·
[`04-roadmap-and-risks.md`](04-roadmap-and-risks.md) (phases, risks, debt) ·
[`05-backend-remediation.md`](05-backend-remediation.md) (the Phase 0 security work).

---

## 1. The decision in one paragraph

Build a **student-only Expo (React Native) app** against the **existing Supabase project** — one backend, one
database, one set of RLS policies, two clients. The admin panel stays on the web. The web app is not
restructured for mobile's benefit. The mobile app is not a compressed website: mock tests and previous-year
questions become the primary surface, navigation is a five-tab bar rather than a mega-menu, and the app adds the
two things the web genuinely cannot do — deadline push notifications and crash-proof offline test attempts.

One thing must happen first. The current security model is RLS and nothing else, and RLS is currently too
permissive to expose to an app binary. A short, mostly-SQL **Phase 0** closes that gap. It is not optional.

---

## 2. Non-negotiables

1. One Supabase project. No second backend, no mirrored database, no BFF.
2. `supabase/migrations/` is the only schema truth. Nothing lives only in production.
3. New shared logic goes into Postgres functions used by **both** clients, so business rules exist once.
4. RLS is only ever tightened. No policy is relaxed to make mobile easier.
5. No secret in the app bundle beyond the anon key. No service-role key, ever.
6. Scores, ranks, streaks, and deadlines are computed by the server. The client displays them.
7. Admin capability never ships in the student binary.
8. Every list is paginated and virtualised from the first commit.
9. Branding is shared by construction — one token file, three consumers — not by discipline.
10. No fabricated data presented as real.

---

## 3. What the audit found that changes the plan

| Finding | Consequence for mobile |
|---|---|
| **There is no application server.** No `app/api/`, no Server Actions, no RPCs. | The backend can be reused wholesale — and RLS is the entire security border, so it must be correct. |
| **RLS permits privilege escalation.** `profiles` UPDATE has no `WITH CHECK`; any user can set `role='admin'`, which grants write access to every content table. | Phase 0.1. Hard launch blocker. |
| `test_answers` is `FOR ALL USING (true)`; `test_attempts` UPDATE is `USING (true)`; four policies carry `OR auth.uid() IS NULL`; `support_requests` SELECT is `USING (true)`. | Anonymous read/write of all users' data, and PII exposure. Phase 0.2–0.3. |
| **Live admin credentials are in the client bundle**, with a one-tap login button. | Cannot ship. Phase 0.4, plus password rotation. |
| **Grading is client-side and the answer key is in the payload.** | Assessment integrity is unenforceable in a binary. Phase 0.7 moves it to Postgres. |
| **Migrations do not reproduce the live database** — five tables exist only in production, and the ordering is unrunnable. | No staging exists, so no RLS change can be rehearsed. Phase 0.6 blocks everything else. |
| **No pagination** (one `.range()` call in the whole codebase); dashboard aggregates ~1,000 rows client-side; `user_performance_summary` exists and is never written. | The dominant data pattern must not cross over. Populating the summary table is the biggest single win for both platforms. |
| **PYQ PDFs are 100% broken** — `pdf_url` doesn't exist, so everything resolves to a W3C dummy file. All three storage buckets are public, so nothing can ever be gated. | Phase 0.8. The headline content type has to work before there's a screen for it. |
| Timeout auto-submit writes **score 0** (stale closure); PYQ drills persist nothing (unseeded `test_id`); the CA importer inserts a nonexistent column and orphans questions. | Live data corruption. Fix before building UI over it. |
| Percentile and rank are fabricated arithmetic against a phantom 1,500-student cohort; the dashboard shows hardcoded stats to new users. | Must not appear in a store-distributed app. Make real or remove. |
| `var(--font-inter)` is never defined — the site has never rendered Inter. Two divergent token sets. | Fix the token source once, for all three surfaces. |
| 66 exam-specific hub components (plus 13 shared, 79 files in total) are hardcoded SEO/editorial content. | Do not port. Deep-link to web. |
| `MobileNav`'s five-tab IA and the CBT palette interaction design are genuinely good. | Carry both over faithfully. |

---

## 4. Stack

| Layer | Choice |
|---|---|
| Runtime | Expo SDK (latest stable), managed workflow, EAS Build + EAS Update |
| Language | TypeScript strict |
| Navigation | Expo Router — same mental model as the Next.js App Router |
| Server state | TanStack Query v5, cache persisted to MMKV |
| Client state | React Context (auth, theme) + local state |
| Local storage | MMKV for KV and the timer hot path; `expo-sqlite` for the attempt answer journal; `expo-secure-store` for the refresh token |
| Styling | NativeWind v4, consuming the shared token file |
| Lists | `FlatList` / `FlashList`, paginated |
| Charts | `victory-native` + `react-native-svg` |
| Math | `react-native-math-view` interim → pre-rendered SVG at ingest |
| PDFs | `react-native-pdf` + `expo-file-system` cache, signed URLs |
| Push | `expo-notifications` + Expo Push, fan-out from a Supabase Edge Function |
| Observability | Sentry (crash + performance); PostHog or Firebase for product analytics |
| Testing | Jest + RNTL; Detox or Maestro for the attempt flow specifically |

---

## 5. The five backend functions

The only additions to the backend, and the only place new logic goes. Each removes a duplicated rule rather
than adding one. All `SECURITY DEFINER` with `SET search_path = public, pg_temp`.

| Function | Returns | Replaces |
|---|---|---|
| `start_test_attempt(test_id)` | `attempt_id`, `deadline_at` | A client-owned timer that can be paused by backgrounding |
| `get_attempt_questions(attempt_id)` | Questions without `correct_option` / `explanation` | Shipping the answer key to the device |
| `submit_test_attempt(attempt_id, answers)` | The full scorecard; **idempotent** | Client-computed scores written by the client |
| `touch_streak()` | `streak_count`, `longest_streak` | A UTC read-modify-write that never resets |
| `get_attempt_percentile(attempt_id)` | Real percentile, rank, cohort size (nulls under 20) | `percentage * 0.95 + accuracy * 0.15` |

---

## 6. Feature mapping at a glance

**Reuse directly:** schema, indexes, types, pure formatters.

**Reuse backend, rebuild UI:** auth screens, mock test catalog, PYQ practice and drills, Current Affairs feed
and articles, CA quiz, Live Forms list and detail, study material, exam directory, bookmarks, question
reports, dashboard presentation, scorecard.

**Modify architecture:** the Supabase client (no cookies, SecureStore, PKCE), session persistence, Google
OAuth, streak, scoring, percentile, the CBT attempt runner, question/math rendering, PYQ PDF delivery, search,
dashboard aggregation, YouTube embeds.

**Build mobile-specific:** push notifications, Live Form deadline reminders, practice and streak nudges, offline
read cache, attempt journal and resume, background-safe timer, onboarding (target exam / preparation level),
profile editing, native share, downloaded-PDF library.

**Not required in mobile:** the entire admin panel, `middleware.ts`, the server Supabase client, the 66
exam-specific hub components, the mega-menu header, all fabricated statistics, all placeholder content, demo
credentials and `email.includes('admin')`.

Full table with rationale: [`02-feature-mapping.md`](02-feature-mapping.md).

---

## 7. Navigation

Five tabs, inherited from `components/layout/MobileNav.tsx` so the mental model transfers:
**Home · Practice · Current · Forms · Profile**.

Two deliberate changes: web's "Exams" tab becomes **Practice** (at that tab a student wants to *do questions*,
not read a directory), and the fifth tab is **Profile** with progress inside it rather than Dashboard-or-Login.

The attempt screen sits **outside** the tab group — full screen, no tab bar, back gesture and Android hardware
back intercepted behind a confirm-exit sheet. Web hides its nav by string-matching the pathname; mobile makes
it structural.

Guest browsing of published content is allowed. Any write requires auth, via a `returnTo` redirect.

Deep links (`taiyaribook://`) are designed in from the start because push notifications depend on them.

---

## 8. Design system

One token source — `shared/theme/tokens.json` — consumed by web Tailwind, web CSS variables, and mobile
NativeWind. Values are taken verbatim from the current web config, so branding is identical from launch:
primary `#4f46e5`, hover `#4338ca`, light `#eef2ff`, secondary `#818cf8`, accent `#f59e0b`, live `#e11d48`,
background `#f8fafc`, surface `#ffffff`, foreground `#0f172a`, muted `#64748b`, border `#e2e8f0`.

The five CBT palette states carry over exactly: not visited `#f1f5f9`, not answered `#ef4444`, answered
`#10b981`, marked `#8b5cf6`, answered+marked `#8b5cf6` with a green dot (an absolutely-positioned `View`, since
`::after` does not exist in RN).

Typography: 16px minimum for body and question text. Inter loaded properly via `expo-font` — and the broken
web `--font-inter` declaration fixed in the same change, so both platforms finally render the intended
typeface.

4px spacing scale, 16px screen gutter, **44×44 minimum touch targets everywhere**. Three flat elevation levels
replace web's hover-dependent `.clay-card` and `backdrop-filter` `.glass-card`. Tokens are authored as
light/dark pairs; only light ships in v1.

Every list-bearing screen ships four states: skeleton, empty, error-with-retry, content.

---

## 9. Data, offline, and the attempt engine

**Data.** TanStack Query with per-type staleness (24 h for reference data, 15 min for deadline-sensitive Live
Forms, `Infinity` for attempt questions, 0 for bookmarks and progress). `useInfiniteQuery` + `.range()` on
every list. Named columns only — never `select('*')` with nested embeds; a 100-question payload drops from
~350 KB to under 100 KB.

**Offline, as scoped:** cache reads, and never lose an attempt. No full offline downloads.

**The attempt engine is the product**, and it is the one place where the web implementation cannot be ported:

- Timer anchored to a server `deadline_at`, reconciled against wall clock on every foreground. A `setInterval`
  is not a clock on a phone.
- Every answer journalled to SQLite immediately — deltas, not a per-second serialisation of the whole map.
- Debounced sync to `test_answers` every ~10 s, so a lost phone doesn't mean a lost attempt.
- Submission through a durable, idempotent sync queue.
- Server-side grading, which removes the timeout-writes-zero failure mode entirely.
- One question rendered at a time; palette state in a reducer.

Exit criterion, and an E2E test: a 180-minute attempt survives a force-quit, an airplane-mode period, and an
OS-initiated kill, and submits the correct score.

---

## 10. Push notifications — why this app exists

The content is time-critical and the web has no notification capability at all.

Prefer **local** notifications wherever the device already knows enough (form deadlines at T-7/T-3/T-1 from a
bookmark, practice reminders, streak-at-risk) — they work offline, cost nothing, and can't be delayed.
**Remote** for new forms in a student's target categories, daily current affairs, new mock tests, and results.

Ask for permission **in context**, never on first launch. Every category individually toggleable, quiet hours
22:00–07:00 IST by default. Over-notifying is the fastest route to an uninstall in this category.

Prerequisite: `bookmarks.content_type` does not currently allow `'live_form'`, so bookmarking a form fails
silently — and bookmarking is the trigger for the reminders. Phase 0.11.

---

## 11. Phases

**Phase 0 — Backend integrity.** Fix `profiles` escalation, attempt/answer policies, `support_requests`; remove
demo credentials and `email.includes('admin')` and rotate the password; remove hardcoded credential fallbacks;
back-fill the five undocumented tables and make migrations runnable in order; stand up **staging**; add
`deadline_at` and the five RPCs; populate `user_performance_summary`; fix PYQ PDFs and make `documents`
private; add the missing `public-assets` write policy; fix the CA importer column and the timeout-zero bug.
In parallel: scaffold Expo, EAS profiles, `shared/`, token file, design-system primitives, Sentry.

*Nothing here is "for mobile" — every item is a correctness or security fix the web app needs regardless. That
is precisely why doing it now does not violate the rule against modifying web for mobile's convenience.*

**Phase 1a — Shell and auth.** Router structure, five tabs, auth, SecureStore session, `AppState` refresh,
onboarding, Sign in with Apple.

**Phase 1b — Read surfaces.** Live Forms, Current Affairs, exam directory, mock test catalog, PYQ library. All
paginated, all four states. Deliberately before the runner: it proves the data layer on low-risk screens.

**Phase 1c — The attempt engine.** The honest bulk of the project. Give it room; don't run it alongside other
features.

**Phase 1d — Practice and progress.** PYQ practice, drills, CA quiz, PDF viewer with cache, bookmarks, real
progress dashboard.

**Phase 1e — Notifications and retention.** Push tokens, preferences, Edge Function fan-out, local reminders,
deep links.

**Phase 1f — Hardening and release.** Performance against targets on a real mid-range Android, the throttled-3G
200-question test, accessibility, store assets, privacy policy, account deletion, staged rollout.

**Phase 2.** Dark mode, compact DB-driven exam hubs, server-side search, pre-rendered math SVG, widgets,
richer analytics.

---

## 12. v1 scope — the audit's recommendation

**In:** auth + guest browsing · onboarding · Home · mock tests with the full CBT runner and server scoring ·
PYQ library, PDF viewer, practice, drills · Current Affairs feed, reader, daily quiz · Live Forms with deadline
reminders · bookmarks (all types) · real progress dashboard · profile, notification preferences, support,
account deletion · push · read cache + attempt resume.

**Out:** rich exam hubs · dark mode · full offline downloads · leaderboards and social · biometric lock · any
admin capability · Realtime · payments.

The reasoning: mock tests and PYQs are what students open a study app to do, and they are where the web
implementation is weakest — so the mobile app is not a second window onto the product but a materially better
version of its core. Current Affairs and Live Forms are cheap to port and give daily-return reasons. Everything
out is SEO-shaped, speculative, or a separate project.

---

## 13. Top risks

| Risk | Response |
|---|---|
| **Phase 0 gets deferred "until after launch"** | Then every later fix is a migration against live user data, and the escalation hole is open to every installed device. Treat as non-negotiable. |
| **The attempt engine takes longer than planned** | Expected. It is the product. Dedicated phase, dedicated E2E suite, generous budget. |
| **Tightening RLS breaks the web app** | The web app relies on permissive policies in places. This is why staging (0.6) comes first and why a full web regression runs before promotion. |
| Math rendering worse than expected | Decide the approach before 1c; prototype against the ugliest real question in the bank. |
| Performance on low-end Android | Buy a genuinely cheap device. Emulators lie. |
| Store rejection (minimum functionality, PYQ content provenance, missing Apple sign-in) | Apple sign-in in 1a; reviewer notes; document content provenance. |
| Scope creep into social or payments during v1 | §12 is the agreed line; changes go through an explicit decision. |

---

## 14. Open questions for you

None of these block starting Phase 0, but each shapes later work:

1. **Inter or the system font?** The web app intends Inter but has never rendered it. Fixing it changes the
   look of the website slightly. Alternative: adopt SF Pro / Roboto deliberately — better performance, and
   honest about current behaviour.
2. **Percentile and rank: make real, or remove?** A real version needs a cohort of meaningful size per test.
   Until then the honest answer is to hide it.
3. **Is a paid tier planned?** Phase 0.8's private-storage work is the groundwork either way, but knowing now
   affects how entitlements are modelled.
4. **Is Hindi content coming?** `profiles.preferred_language` supports `'en'` and `'hi'` and nothing uses it.
   If bilingual content is planned, i18n should go in at 1a rather than being retrofitted.
5. **Who owns Phase 0?** It is mostly SQL against production. It needs someone with database access and a
   maintenance window.

---

## 15. Definition of done for v1

A student can install the app, sign up, pick their target exam, browse forms and current affairs offline from
cache, take a full-length mock test that survives a phone call and a force-quit, receive an honest
server-computed scorecard, review solutions, see real progress over time, bookmark a form and get a
notification before it closes — and no part of that is powered by a fabricated number, a placeholder PDF, or a
policy that lets another student read their answers.

---

**Awaiting your approval before any implementation begins.** If the blueprint is right, the first commit is
Phase 0.6 — staging — because nothing else can be tested safely until it exists.
