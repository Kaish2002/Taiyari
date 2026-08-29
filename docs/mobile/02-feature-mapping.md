# WEB → MOBILE Feature Mapping

Classification key:

| Code | Meaning |
|---|---|
| **RD** | Reuse directly — the same code or query moves across essentially unchanged |
| **RB** | Reuse backend, rebuild UI — the Supabase query is kept, the presentation is rewritten native |
| **MA** | Modify architecture — the current design does not survive the move; the mechanism itself changes |
| **MS** | Build mobile-specific — no web equivalent exists, or the mobile version is a different product surface |
| **NR** | Not required in mobile |

---

## C. Feature mapping

### C.1 Foundation

| Feature | Class | Rationale and required work |
|---|---|---|
| Supabase project, schema, indexes | **RD** | One backend, one database. No second project, no mirror. |
| `supabase-js` client | **MA** | `@supabase/ssr`'s `createBrowserClient` is cookie- and `document`-based. Mobile uses `createClient` from `@supabase/supabase-js` with `AsyncStorage`/SecureStore as the auth storage adapter, `detectSessionInUrl: false`, `autoRefreshToken: true`, plus `react-native-url-polyfill`. Same URL, same anon key, different transport. |
| `lib/types.ts` | **RD** | Move to a shared package. Fix the `PYQPaper` drift first — the type currently describes columns that do not exist. |
| `lib/utils/formatters.ts` | **RD** | Pure functions. Caveat: `Intl.DateTimeFormat('en-IN')` needs a Hermes build with full ICU, otherwise `formatDate` degrades silently. Verify early. |
| `lib/utils/analytics.ts` (`evaluateTestSubmission`) | **MA** | Logic is portable and correct in shape, but it must **stop being the system of record**. Move to a Postgres RPC that both clients call; keep a local copy for instant optimistic feedback only. |
| `lib/utils/deadlineHelper.ts` | **MA** | Date arithmetic is reusable; `badgeStyle()` returns raw Tailwind class strings (e.g. `dot: 'bg-rose-500 animate-pulse'` at line 98), so web CSS is embedded in shared business logic. Refactor to return semantic tokens (`'urgent' \| 'open' \| 'upcoming' \| 'closed'`) and let each platform map tokens to styles. Its inputs are `TIMESTAMPTZ` columns, so the module itself is timezone-safe — the IST off-by-one lives in `app/admin/live-forms/page.tsx:184-185`, on the write path. |
| `middleware.ts` | **NR** | No request/response cycle on mobile. Its job becomes navigation guards. |
| `lib/supabase/server.ts` | **NR** | No server on mobile. |

### C.2 Auth and account

| Feature | Class | Rationale and required work |
|---|---|---|
| Email/password sign-in and sign-up | **RB** | Same GoTrue calls; native forms, native keyboard handling, native validation. |
| Google OAuth | **MA** | Web's `redirectTo: /auth/callback` targets a route that does not exist. Mobile needs `expo-auth-session` with a custom scheme and a real callback. Fix web at the same time — one shared, working callback. |
| Session persistence | **MA** | Cookies → SecureStore for the refresh token. This is a security requirement, not a convenience: a token in plain `AsyncStorage` is readable on a rooted device. |
| `AuthContext` | **RB** | Keep the shape (`user`, `profile`, `loading`, `isAdmin`). Remove three things: the `email.includes('admin')` fallback, `DEMO_CREDENTIALS`, and the client-side `role` assignment in `fetchProfile`. None of them may exist in a shipped mobile binary. |
| `isAdmin` in the mobile app | **MA** | The student app should not compute or care about admin status. Drop it. |
| Profile editing | **MS** | No such screen exists on web. Mobile needs one — target exams, preparation level, language, display name, avatar. This is the natural home for onboarding. |
| Streak | **MA** | Client-side read-modify-write with a UTC day boundary that never resets. Replace with a Postgres RPC using `Asia/Kolkata`, called by both clients. |

### C.3 Practice and assessment — the core of the mobile app

| Feature | Class | Rationale and required work |
|---|---|---|
| Mock test catalog | **RB** | Same tables, but add `.range()` pagination and a `FlatList`. Do not port the client-side filter-over-whole-table pattern. |
| Mock test instructions | **RB** | Becomes a pre-flight sheet: duration, marking scheme, section layout, network warning. Also the place to acquire the server-issued deadline. |
| **CBT attempt runner** | **MA** | The single largest piece of work and the product's core value. See §C.3.1. |
| Scoring | **MA** | Must move server-side. A client-computed score written to `test_attempts` is not defensible on a platform where the binary is on the user's device. |
| Result / scorecard | **RB** | Same data shape; native charts. Remove the fabricated fallbacks (`percentile \|\| 84.5`, `rank \|\| 24`, `avgTime \|\| 42`) — show "not available" instead of inventing numbers. |
| Percentile and rank | **MA** | Either compute honestly from `test_attempts` for that `test_id` via an RPC, or remove the feature. Do not ship the current formula to a mobile store. |
| PYQ PDF library | **MA** | Broken today (`pdf_url` doesn't exist). Fix the read path to `pdf_storage_path` + `storage_bucket`, move buckets to private, and serve signed URLs. On mobile, render with `react-native-pdf` and cache to `expo-file-system`. |
| PYQ interactive practice | **RB** | Already paginated — the one screen whose data layer ports cleanly. Change the interaction: the answer should not be revealed on the same tap that selects it. |
| PYQ topic drill | **RB** | Fix the hardcoded `test_id` first, or drills continue to persist nothing. Excellent mobile fit — short sessions, one question per screen, swipe navigation. |
| Question rendering + KaTeX | **MA** | `katex.renderToString` + `dangerouslySetInnerHTML` has no RN equivalent. Options, in order of preference: pre-render math to SVG at ingest time and store it (fastest, best UX, no runtime cost); `react-native-math-view`; a `WebView` per question (avoid — unusable in a `FlatList`). Decide before Phase 2. |
| Bookmarks | **RB** | Same polymorphic table. Two prerequisites: the `content_type` CHECK constraint does not include `'live_form'`, so bookmarking a form currently fails silently — and form-deadline reminders are triggered by bookmarking, so this blocks a headline mobile feature. Also add `.eq('content_type', ...)` to the delete calls, which currently omit it. |
| Question reports | **RB** | Table exists and works. Mobile gets a long-press affordance on a question. |

#### C.3.1 The CBT runner — why this is "modify architecture", not "rebuild UI"

Five properties of the web runner are unsafe on a phone:

1. **The timer is a tick-decrement `setInterval`.** iOS suspends the JS thread within seconds of
   backgrounding and Android throttles aggressively. A student who takes a call loses arbitrary time — or
   gains it. The timer must be anchored to an absolute `deadline_at` issued by the server when the attempt is
   created, with an `AppState` listener reconciling against wall-clock time on foreground. This also closes
   the current pause-indefinitely exploit.
2. **Answers are written once, at submit.** A 180-minute attempt with a single write at the end is a data-loss
   guarantee on mobile. Answers must be persisted incrementally — locally on every selection, synced to
   `test_answers` on a debounce.
3. **`localStorage` is synchronous; `AsyncStorage` is not.** The current code reads storage synchronously
   during load and writes the entire answers map every second. Both need restructuring; a per-second
   `JSON.stringify` + async write of a 200-question map will visibly jank on a mid-range Android device. Use
   MMKV (synchronous, fast) or a debounced SQLite write.
4. **The whole test is loaded into one `useState` array**, each question carrying its full explanation text.
   Combined with the once-per-second persist and the `taiyari_last_result_*` blob, this is a plausible
   out-of-memory path on a 3 GB device.
5. **The answer key is in the payload.** On web this is bad. On mobile, where the bundle can be inspected and
   traffic proxied at leisure, it is untenable. Questions must be served without `correct_option` and
   `explanation` until submission — via a view, a column-restricted policy, or an RPC.

Everything else about the runner — the five-state palette, sections, mark-for-review, save-and-next, the
mobile palette drawer — is well-designed and should be carried over faithfully. The *interaction design* is an
asset; the *state and persistence architecture* is not.

### C.4 Content

| Feature | Class | Rationale and required work |
|---|---|---|
| Current Affairs feed | **RB** | Same tables. Replace the calendar-first IA with an infinite-scroll feed plus a date jump — calendar-first is a desktop pattern. Add `.range()`. |
| CA article detail | **RB** | Native typography. Replace `.single()` with `.maybeSingle()` and a real not-found state. |
| CA YouTube embeds | **MA** | `<iframe>` → `react-native-youtube-iframe`, or hand off to the YouTube app via `Linking`. Given the audience, prefer in-app playback. |
| CA daily quiz | **RB** | Reuse the drill engine. It currently persists nothing — fix that once, server-side, and both platforms benefit. |
| Study material | **RB** | Same table; signed URLs; native PDF viewer; download-and-cache. |
| Live Forms list and detail | **RB** | Genuinely good mobile content — deadline-driven, glanceable. Same queries, `FlatList`, native filter sheet. |
| Live Forms reminders | **MS** | The highest-value mobile-only feature in the product. See §C.6. |
| "Apply Officially" | **RB** | `Linking.openURL`. Consider an in-app browser so students do not lose their place. |
| Exam directory (`/exams`) | **RB** | DB-driven, ports cleanly. |
| **Bespoke exam hubs (66 components)** | **NR** | See §R.1. |
| Search | **MA** | Currently a client-side filter over already-loaded data, which cannot work when data is paginated. Mobile needs server-side search against the existing GIN index on `questions.question_text`. |

### C.5 Dashboard and progress

| Feature | Class | Rationale and required work |
|---|---|---|
| Dashboard stats | **MA** | Stop fetching 10 attempts + ~1,000 answer rows and aggregating in the client. Populate `user_performance_summary` — the table already exists and is unused — via a trigger or RPC on submit, and read one row. This is the single biggest performance win available, on both platforms. |
| Charts | **RB** | `recharts` is DOM/SVG. Use `victory-native` or `react-native-svg`. Keep the score-trend line; drop the dead `BarChart` import. |
| Fake fallback statistics | **NR** | Must not ship. See §R.3. |
| Weak/strong topic analysis | **RB** | Good logic, wrong location. Move the aggregation into the summary table; keep the presentation. |
| Percentile / rank | **MA** | As §C.3. |

### C.6 Mobile-specific features

| Feature | Class | Justification |
|---|---|---|
| **Push notifications** | **MS** | The product's core value is deadline-sensitive: application windows close, daily current affairs publish, new mock tests appear. Web has no notification mechanism at all. This is the strongest argument for the app existing. |
| **Live Forms deadline reminders** | **MS** | A bookmarked form with a closing date and no reminder is a missed opportunity. Bookmark → scheduled local notification at T-7d / T-3d / T-1d, plus server-side push for new forms in the user's target categories. |
| **Daily practice / CA streak nudge** | **MS** | A local notification at a user-chosen hour. Directly serves retention. |
| **Offline read cache + attempt resume** | **MS** | Indian mobile networks are unreliable and the audience often studies on the move. Cache list and article reads; persist in-progress attempts locally and sync on reconnect. (Full offline downloads are explicitly out of scope for v1.) |
| **Background-safe timer** | **MS** | Required correctness work, not a feature. See §C.3.1. |
| **Onboarding: target exam selection** | **MS** | `profiles.target_exams` and `preparation_level` already exist in the schema and no web screen ever sets them. First launch is the right moment, and it makes every subsequent screen personalisable. |
| **App-native share** | **MS** | `navigator.share` → RN `Share`. Student word-of-mouth is the primary growth channel for this category. |
| **Biometric app lock** | **MS** | Optional, low cost via `expo-local-authentication`. Defer past v1. |
| **Downloaded-PDF library** | **MS** | Cache signed-URL PDFs to `expo-file-system` for re-reading without re-download. A cache, not an offline sync engine. |

### C.7 Admin

| Feature | Class | Justification |
|---|---|---|
| Entire admin panel (9 pages, ~7,000 lines) | **NR** | Keep it web-only. The rationale is not effort avoidance: these are dense data-entry surfaces — a CSV import wizard with column mapping, a 1,461-line Current Affairs editor, question banks with inline option editing. They need a keyboard, a wide viewport, and a file system. Rebuilding them for touch would be expensive and produce a worse tool. |
| Emergency admin actions on mobile | **MS**, deferred | If a genuine need appears later (unpublish a bad question, resolve a support ticket), build a *separate, minimal* admin app or a responsive web view — not a port. Do not add admin capability to the student binary; it widens the attack surface of the app most users have installed. |

---

## R. Features that should NOT be copied from the web

### R.1 The bespoke exam-hub components

`components/exam/{upsc,ssc,cuet,neet}/` contains 66 exam-specific components (upsc 19, ssc 19, cuet 17,
neet 11), plus 13 shared components in the `components/exam/` root and three `*Data.ts` files of hardcoded
editorial content — syllabus breakdowns, cutoff trend tables, FAQ accordions, university explorers, admission
journey diagrams, optional-subject guides. 79 files in total.

These exist to rank in Google. That job is done by the web app and cannot be done by an app binary. Porting
them would mean maintaining two copies of a large body of editorial content, in the platform where it has the
least value and is hardest to update.

Instead: give mobile a compact, DB-driven exam hub (overview, key dates from `exam_updates`, pattern, and
entry points into PYQs and mock tests), and deep-link to the web hub for long-form editorial reading. If that
content later proves valuable in-app, move it into the database first so both platforms read one source.

Worth noting for whoever does that migration: the 13 shared components in `components/exam/` root
(`ExamHubContainer`, `ExamHero`, `MockTestSection`, `PYQSection`, `SubjectCards`, `ExamOverview`,
`ImportantDates`, and so on) are the DB-driven ones and are the right model for the compact mobile hub. The 66
exam-specific ones are the hardcoded editorial layer.

### R.2 Every "fetch the whole table and filter in JavaScript" pattern

This is the dominant data-access idiom in the codebase and it must not cross over. It is tolerable on a
desktop browser with seed data and untenable on a phone with a real content library. Every mobile list starts
paginated, with server-side filtering. Where a web screen filters in a `useMemo`, the mobile equivalent
filters in the query.

### R.3 Fabricated data presented as real

Three specific things must not exist in the mobile app:

- The hardcoded dashboard fallback at `app/dashboard/page.tsx:160-182`, which fires whenever a user has no
  subject data — i.e. for every new user. It invents accuracy 74, average score 145, best 162, 100 questions
  attempted, 65 PYQs, 4,800 seconds of study time, a four-point score chart (lines 278-283), and fabricated
  `subjectStats`, `weakTopics` and `strongTopics` (lines 162-176). A new user seeing invented statistics about
  themselves is a trust problem, and on a phone it is indistinguishable from real data.
- `{profile?.streak_count || 5}` at line 324 — a brand-new user is told they have a five-day streak, and a
  student whose streak has legitimately dropped to 0 is shown 5.
- The percentile/rank formula (`lib/utils/analytics.ts:182-183`):
  `clamp(percentage * 0.95 + accuracy * 0.15, 25.0, 99.8)` against a phantom cohort of 1,500, presented to
  students as an All India Rank. Either make it real from `test_attempts`, or remove it. Shipping a fabricated
  national ranking in an app store is a reputational and arguably a consumer-protection risk.

Empty states should say "Attempt your first test to see your analytics." That is more honest and better UX.

### R.4 Placeholder content on production paths

The Rickroll YouTube URL (`dQw4w9WgXcQ`) and the W3C `dummy.pdf` are live fallbacks in the Current Affairs
hub, the four "Revision Capsule" cards, the PYQ library, the PDF modal, and the study-material admin. Mobile
must fail visibly instead — a real empty state, and a logged error.

### R.5 `email.includes('admin')`, `DEMO_CREDENTIALS`, and client-side role assignment

None of these may appear in a distributed binary. A shipped app is decompilable; hardcoded working admin
credentials in it are a breach waiting to happen. Remove from web too, in the same change.

### R.6 Client-side authority over grades, streaks, and scores

On web this is bad practice. On mobile it is worse: the attacker owns the runtime completely. Anything that
determines a score, a rank, a streak, or a leaderboard position must be computed by Postgres.

### R.7 The client-side-only admin gate

`app/admin/layout.tsx` decides what React renders and nothing more. As a *pattern* it must not be reused — not
for admin, and not for any premium or entitlement gating added later. Mobile gating must be enforced by RLS,
with the UI merely reflecting it.

### R.8 Desktop-first interaction patterns

- The 1,050-line mega-menu Header. Mobile has a five-tab bar; that is the right answer.
- Calendar-first Current Affairs navigation. Feed-first, with a date jump.
- `confirm()` / `alert()` guarding destructive actions. Native modals, or undo-based flows.
- Anything discoverable only on `:hover` — there is no hover on touch.
- HTML `<table>` layouts (the dashboard sectional breakdown). Card lists or `FlatList` rows.
- `<select>` dropdowns. Bottom sheets.
