# Development Phases, Risks and Technical Debt

---

## P. Development phases

Sequencing principle: **nothing is built on top of something that is known to be broken.** The audit found
that several mobile features depend on backend behaviour that does not currently work (PYQ PDFs resolve to a
dummy file, drills persist nothing, scoring is client-authored, streaks never reset). Building mobile UI over
those would mean shipping the same defects twice and then fixing them twice.

Hence Phase 0. It is small, it is mostly SQL, and it is the highest-leverage work in the whole plan.

### Phase 0 — Backend integrity and foundations

*Prerequisite for everything. Detail in `05-backend-remediation.md`.*

| # | Work | Why it is here and not later |
|---|---|---|
| 0.1 | Fix the `profiles` UPDATE policy (add `WITH CHECK`, block `role` changes) | Privilege escalation to admin. Shipping an app that hands every user the anon key while this is open is not defensible. |
| 0.2 | Fix `test_answers` / `test_attempts` policies; remove `OR auth.uid() IS NULL` | Any client can read and rewrite every user's attempts. |
| 0.3 | Fix `support_requests` SELECT | PII exposure. |
| 0.4 | Remove `DEMO_CREDENTIALS`, the demo-login button, `email.includes('admin')`, client-side role assignment; rotate the exposed password | Cannot ship in a decompilable binary. |
| 0.5 | Remove hardcoded URL/anon-key fallbacks; move to env with a fail-fast check | Credentials must be rotatable. |
| 0.6 | Back-fill migrations for the five undocumented tables; make the migration set runnable in order | Without this, no reproducible staging environment — and mobile development without staging means testing against production data. |
| 0.7 | Add `deadline_at`, `server_scored` to `test_attempts`; add the five RPCs with pinned `search_path` | The mobile timer, resume, and honest scoring all depend on these. |
| 0.8 | Populate `user_performance_summary` on submit | Removes the dashboard's ~1,000-row client aggregation for both platforms. |
| 0.9 | Fix `pyq_papers` PDF read path; make `documents` private; signed URLs | PYQ PDFs are the most-requested content type and are currently 100% broken. |
| 0.10 | Add the missing `public-assets` write policy | Uploads to it currently fail. |
| 0.11 | Fix the `question_options.is_correct` insert in the CA importer (the column does not exist; the insert fails and orphans committed `questions` rows) | Silent data corruption in the content pipeline. |
| 0.12 | Fix the timeout auto-submit stale closure that records score 0 | Live data corruption, affecting real attempts today. |

Nothing in Phase 0 is "for mobile". Every item is a correctness or security fix that the web app needs
regardless — which is precisely why doing it here does not violate the rule against modifying web for mobile's
convenience.

**Parallel track, same phase:** Expo app scaffolded, EAS configured, three build profiles, Supabase client
wired, `shared/` package created with types and formatters, `shared/theme/tokens.json` extracted, design-system
primitives (`Text`, `Button`, `Card`, `Badge`, `Sheet`, `Skeleton`, `EmptyState`, `ErrorState`) built, Sentry
installed. Producing a build that installs on a device and shows a themed empty screen is the Phase 0 exit
criterion for the app side.

### Phase 1 — v1 scope (the audit's recommended cut line)

You asked the audit to decide what goes in v1. The recommendation:

**In v1:**

| Area | What ships |
|---|---|
| Auth | Email/password sign-in, sign-up, password reset, Google OAuth, guest browsing of published content |
| Onboarding | Target exam + preparation level → `profiles` (fields already exist, nothing sets them today) |
| Home | Continue-where-you-left-off, today's current affairs, closing-soon forms, streak |
| **Mock tests** | Catalog, pre-flight, **the full CBT runner**, server-side scoring, scorecard, solutions review |
| **PYQs** | Paper library, PDF viewer with cache, interactive practice, topic drills |
| Current Affairs | Feed, article reader, daily quiz |
| Live Forms | List, detail, deadline badges, apply-out, **reminder notifications** |
| Bookmarks | All four content types, including `live_form` (which web lacks) |
| Progress | Real stats from `user_performance_summary`, score trend, subject strengths — no fabricated numbers |
| Profile | Edit, notification preferences, downloads, support, sign-out, **delete account** |
| Push | Form deadlines, daily CA, new mock tests, practice reminder |
| Offline | Read cache + attempt resume |

**Deferred past v1, with reasons:**

| Deferred | Why |
|---|---|
| Rich exam hubs (the 66 exam-specific components) | SEO content; deep-link to web instead (§R.1) |
| Dark mode | Tokens built as pairs from day one so it is cheap later, but not a launch blocker |
| Full offline downloads | Out of agreed scope |
| Leaderboards, social, discussions | New product surface, new moderation burden, no backend today |
| Biometric lock | Nice, not needed |
| Any admin capability | Web-only by decision |
| Realtime | Nothing requires it |
| Payments / premium | Requires private storage and entitlement RLS — Phase 0's storage work is the groundwork, but the feature is its own project |

The reasoning for this cut: mock tests and PYQs are what students actually open a study app to do, and they are
also where the current web implementation is weakest — which means the mobile app is not merely a second
window onto the product but a materially better version of its core. Current Affairs and Live Forms are cheap
to port (the backend works) and give daily-return reasons. Everything deferred is either SEO-shaped,
speculative, or a separate product.

### Phase order within Phase 1

Ordered so each step de-risks the next, rather than by feature size.

**Phase 1a — Shell and auth.** Expo Router structure, five tabs, auth screens, session persistence in
SecureStore, `AppState` token refresh, onboarding, profile read. *Exit: a real user can sign in, land on Home,
kill the app, and reopen it still signed in.*

**Phase 1b — Read surfaces.** Live Forms, Current Affairs, exam directory, mock test catalog, PYQ library.
All paginated, all four UI states, TanStack Query with the persisted cache. *Exit: browsing works, feels
instant on second visit, and degrades gracefully offline.* This phase deliberately comes before the attempt
runner: it proves the data layer, cache, pagination, and design system on low-risk screens.

**Phase 1c — The attempt engine.** The largest and most sensitive module. `start_test_attempt`, server-anchored
timer with `AppState` reconciliation, the SQLite answer journal, the palette state machine, sections,
mark-for-review, submit through the sync queue, server-side scoring, scorecard, solutions review. *Exit: a
180-minute attempt survives a force-quit, an airplane-mode period, and an OS-initiated kill, and submits the
correct score.* Ship an E2E test for exactly that.

**Phase 1d — Practice and progress.** PYQ interactive practice, topic drills, CA daily quiz, PDF viewer with
cache, bookmarks, progress dashboard from the summary table. Reuses the Phase 1c engine, which is why it comes
after.

**Phase 1e — Notifications and retention.** Push registration, `push_tokens`, `notification_preferences`,
Edge Function fan-out, local deadline reminders on bookmark, practice reminders, streak nudge, deep links.
*Exit: bookmarking a form schedules three local notifications that deep-link correctly from a cold start.*

**Phase 1f — Hardening and release.** Performance pass against §M targets on a real mid-range Android; the
throttled-3G 200-question test; accessibility (font scaling, contrast, labels); crash-free-session baseline;
store assets, privacy policy, account deletion; internal track / TestFlight; then staged rollout.

### Phase 2 — After launch, informed by real data

Dark mode. Compact DB-driven exam hubs. Server-side search. Pre-rendered math SVG at ingest (replacing the
runtime renderer). Widgets and quick actions. Richer analytics with time-per-question. Possibly a minimal
separate admin surface for urgent content fixes — separate binary, never the student app.

### Rough shape of effort

Given one competent React Native developer, Phase 0 is roughly one to two weeks (mostly SQL and small web
edits), 1a about a week, 1b two weeks, **1c three to four weeks — the honest bulk of the project**, 1d two
weeks, 1e one to two weeks, 1f two weeks. Treat these as relative weights rather than commitments; 1c is the
one that reliably takes longer than expected, and the one where cutting corners is most expensive.

---

## Q. Risks and technical debt

### Q.1 Inherited technical debt (exists today, mobile must not absorb it)

| Debt | Impact on mobile | Mitigation |
|---|---|---|
| **RLS is permissive on user data** | The whole authorization story | Phase 0.1–0.3, before any public build |
| **Migrations do not reproduce the live schema** — five tables exist only in production; ordering is unrunnable | No reproducible staging; mobile tests against production | Phase 0.6. This is the quietest and most dangerous item on the list. |
| **Client-side grading and answer keys in the payload** | Assessment integrity is unenforceable in a binary | Phase 0.7 RPCs |
| **No pagination anywhere** (one `.range()` in the entire codebase) | Every list breaks at real content volume | Paginated from day one on mobile |
| **Dashboard aggregates ~1,000 rows client-side**; `user_performance_summary` exists and is unused | Slow, battery-hungry, poor offline | Phase 0.8 |
| **`pyq_papers` has no `pdf_url`; every PDF resolves to a W3C dummy** | The headline content type is broken | Phase 0.9 |
| **PYQ drills reference an unseeded `test_id`** (`…555501`, `…555506`, `…555507` dangle; `…555504`/`…555505` are seeded) | Drill results silently vanish | Phase 0 data fix |
| **Fabricated percentile / rank / dashboard stats** | Reputational and arguably consumer-protection risk in a store listing | Real RPC or remove the feature |
| **Placeholder content live in production** (Rickroll video, dummy PDF) | Embarrassing in a reviewed app | Real empty states |
| **`var(--font-inter)` never defined** | The intended typeface has never actually rendered | Fix both platforms, or adopt the system stack deliberately |
| **Two divergent token sets** | Branding drift across three surfaces | `shared/theme/tokens.json` |
| **Business logic contaminated with CSS** (`deadlineHelper.badgeStyle`) | Cannot share the module | Return semantic tokens |
| **UTC-vs-IST date handling** (`new Date('YYYY-MM-DD')`, streak on UTC midnight) | Off-by-one deadlines; streaks that never reset | Standardise on `Asia/Kolkata` in the RPCs |
| **`support_tickets` writes silently discarded** | Students believe they contacted support | Fix the table/insert mismatch |
| **No tests, no linting beyond `next lint`, no error tracking, no analytics** | No safety net for either platform | Mobile ships with Jest, Detox/Maestro on the attempt flow, and Sentry |
| **837-line and 1,461-line components** | Sets a precedent mobile should not follow | Thin routes, logic in hooks (§E) |

### Q.2 Delivery risks

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| **The attempt engine takes far longer than planned** | High | High | It is the product. Build it in 1c with a dedicated E2E suite; do not let it slip in beside other features. Budget generously. |
| **Phase 0 is skipped or deferred "until after launch"** | Medium | Severe | Then the app ships on a broken foundation and every fix afterwards is a migration against live user data. Treat Phase 0 as non-negotiable. |
| Math rendering turns out to be worse than expected | Medium | Medium | Decide the approach (§G.5) before 1c starts; prototype with the ugliest real question in the bank. |
| Schema drift between production and migrations bites mid-build | Medium | High | Phase 0.6, plus a CI check that migrations apply cleanly to an empty database. |
| RLS tightening breaks the existing web app | Medium | Medium | The web app relies on permissive policies in places (anonymous attempt inserts). Test web against the tightened policies on staging before production. This is the main reason staging must exist first. |
| Store rejection (iOS minimum functionality, IP of PYQ content, missing Apple sign-in) | Medium | Medium | Sign in with Apple in 1a; reviewer notes; content provenance documented. |
| Push over-notification drives uninstalls | Medium | Medium | Granular preferences, quiet hours, prefer local notifications, cap frequency. |
| Performance on low-end Android | Medium | High | Buy a genuinely cheap test device. Emulators lie. |
| `shared/` package accumulates web-only code | Medium | Low | Lint rule banning `window`/`document`/CSS strings, enforced in CI. |
| Content pipeline stays web-admin-only and becomes a bottleneck | Low | Medium | Acceptable; admin stays web by decision. Revisit only if editorial throughput actually suffers. |
| Scope creep into social, leaderboards, or payments during v1 | Medium | High | The Phase 1 cut line above is the agreed answer; changes go through an explicit decision, not a sprint. |

### Q.3 Debt the mobile app will deliberately take on

Being honest about this now is cheaper than discovering it later:

- **Light mode only in v1**, with dark-ready tokens. Deliberate.
- **A local copy of the grading logic** for optimistic feedback, with the server as the authority. Two copies
  of one rule is a drift risk; the mitigation is that only the server's result is persisted or displayed as
  final.
- **No monorepo initially.** `shared/` is a directory, not a published package. Fine at two consumers; revisit
  if a third appears.
- **`react-native-math-view` as an interim** math renderer, to be replaced by pre-rendered SVG.
- **No offline writes** beyond the attempt journal and sync queue.

Each is a conscious trade, recorded here so a future session does not mistake it for an oversight.
