# Recommended Mobile Architecture

Decisions locked with you before writing: **Expo managed workflow + EAS**, **cache-and-resume offline (no full
downloads)**, **v1 scope decided by the audit**, **docs live in the repo**.

---

## D. Recommended mobile architecture

### D.1 The shape of the system

```
┌───────────────────────────────┐   ┌────────────────────────────────┐
│  TaiyariBook Web (Next.js 15) │   │  TaiyariBook Mobile (Expo)     │
│  • marketing / SEO hubs       │   │  • student app only            │
│  • student surfaces           │   │  • Expo Router                 │
│  • admin panel (web-only)     │   │  • TanStack Query + MMKV       │
└──────────────┬────────────────┘   └───────────────┬────────────────┘
               │                                    │
               │   anon key + user JWT              │  anon key + user JWT
               └──────────────┬─────────────────────┘
                              ▼
              ┌──────────────────────────────────────┐
              │   ONE Supabase project (existing)     │
              │   fgeynvegdligvuqwprks                │
              ├──────────────────────────────────────┤
              │ GoTrue · PostgREST · Storage          │
              │ Postgres + RLS  ← the security border │
              │ NEW: RPCs (score, streak, attempt)    │
              │ NEW: Edge Functions (push fan-out)    │
              └──────────────────────────────────────┘
```

No second backend. No mirrored database. No BFF. One project, one schema, one set of policies, two clients.

### D.2 The one deliberate addition: a thin trust layer in Postgres

Everything above is "reuse", with a single exception that needs justifying, because the architecture rules say
not to make changes without explaining why.

Today there is no server-side logic at all: no `app/api/`, no Server Actions, no RPCs. The client fetches the
answer key, grades itself, and writes its own score. On the web this is a weak-but-survivable posture. Shipping
it in a mobile binary is different in kind, not degree — the app is on the student's device, decompilable, and
its traffic is proxyable at leisure. Any student who wants a perfect score gets one, and there is no way to
tell the difference afterwards.

So the mobile app requires a small number of **database functions**, added *alongside* the existing schema:

| Function | Purpose | Why it must be server-side |
|---|---|---|
| `start_test_attempt(test_id)` | Creates the attempt row, returns `attempt_id` + absolute `deadline_at` | The clock must not be client-defined. Also closes the current "background the app to pause the timer" hole. |
| `submit_test_attempt(attempt_id, answers jsonb)` | Grades against the key, writes `test_attempts` + `test_answers`, refreshes `user_performance_summary`, returns the scorecard | Scores must not be client-authored. |
| `get_attempt_questions(attempt_id)` | Returns questions **without** `correct_option` / `explanation` | The answer key must not be in the payload before submission. |
| `touch_streak()` | Increments the streak using `Asia/Kolkata` day boundaries | Currently client read-modify-write on a UTC boundary that never resets. |
| `get_attempt_percentile(attempt_id)` | Real percentile/rank from `test_attempts` for that test | Currently fabricated arithmetic presented as an All India Rank. |

This is not a second backend. These are five functions in the existing database, callable by both clients,
which *remove* duplicated logic rather than adding it — the grading rules stop existing in two codebases and
start existing in one.

**They also benefit the web app**, which is the argument for doing it here rather than declaring it out of
scope. This does not violate "do not modify the web application merely to make mobile development easier": the
motivation is assessment integrity and data correctness, both of which are already broken on web today (see
`04-roadmap-and-risks.md` §Q). Mobile is the forcing function, not the justification. The web app can adopt the
RPCs on its own schedule; nothing breaks if it lags.

### D.3 Technology choices

| Concern | Choice | Why |
|---|---|---|
| Runtime | Expo SDK (latest stable), managed | EAS Build, EAS Update for JS-only fixes without store review, `expo-notifications`, `expo-file-system`, dev clients. A single dev without a Mac can still ship iOS. |
| Language | TypeScript, `strict: true` | Matches web. `strict` is already on there. |
| Navigation | **Expo Router** (file-based, on React Navigation) | The mental model matches the Next.js App Router the team already knows — `app/`, layouts, dynamic segments, groups. Cheapest possible context switch. Deep links come free, which push notifications need. |
| Server state | **TanStack Query v5** + persisted MMKV cache | Web has no caching library, so every navigation refetches everything. On mobile that is unacceptable. Query gives caching, dedupe, retries, `staleTime`, infinite queries for pagination, and offline persistence in one dependency. |
| Client state | React Context (auth, theme) + local `useState` | The app has very little global state. Redux/Zustand is not warranted. |
| Local persistence | **MMKV** for KV; **`expo-sqlite`** only for the attempt journal | MMKV is synchronous, which the timer/answer hot path needs (`AsyncStorage` is async and will drop writes on background). SQLite for the answer journal because it must survive a crash mid-write. |
| Secrets | `expo-secure-store` for the refresh token | Keychain / Keystore, not plaintext. |
| Styling | **NativeWind v4** | Same Tailwind class vocabulary and the same `tailwind.config.ts` token values as web, so branding stays in sync by construction rather than by discipline. |
| Lists | `FlatList` / `FlashList` | Every list is paginated and virtualised from day one. |
| Charts | `victory-native` + `react-native-svg` | `recharts` is DOM-bound. |
| Math | Pre-rendered SVG at ingest, fallback `react-native-math-view` | See §G.5. |
| PDFs | `react-native-pdf` + `expo-file-system` cache | Signed URLs, cached locally after first fetch. |
| Push | `expo-notifications` + Expo Push Service, fan-out from a Supabase Edge Function | Avoids managing FCM/APNs credentials directly. |
| Errors | Sentry (`@sentry/react-native`) | Web has zero observability. A mobile app without crash reporting is unshippable. |
| Analytics | PostHog or Firebase Analytics | Needed to decide what to build next; also zero today. |
| Testing | Jest + `@testing-library/react-native`; Detox or Maestro for the attempt flow | The CBT runner is the one flow where a regression costs a student their exam. It gets an E2E test. |

### D.4 Code sharing between web and mobile

Full monorepo migration of the existing Next.js app is a large, risky change to a working product, and the
rules say not to reorganise the web app for mobile's convenience. So: **do not restructure the web repo now.**

Start with the mobile app in its own directory and a small `shared/` package containing only genuinely
platform-neutral code:

```
Taiyarii/
  app/, components/, lib/        ← existing web app, untouched
  supabase/migrations/           ← shared, single source of schema truth
  shared/                        ← NEW, small, platform-agnostic
    types/                       ← moved from lib/types.ts
    constants/                   ← exam categories, difficulty labels, marking schemes
    utils/                       ← formatters, deadline math (returning semantic tokens, not CSS)
    queries/                     ← query-builder fragments: select strings, filter helpers
  mobile/                        ← NEW Expo app
  docs/mobile/                   ← these documents
```

Hard rule for `shared/`: **no `window`, no `document`, no `localStorage`, no CSS class strings, no JSX.** If it
cannot run in Node and in Hermes unchanged, it does not belong there. Enforce with a lint rule, not a
convention.

Web adopts `shared/` opportunistically via re-exports (`lib/types.ts` becomes `export * from '@/shared/types'`).
That is a mechanical, zero-behaviour-change edit, not a redesign.

---

## E. Recommended folder structure

```
mobile/
├── app/                                  # Expo Router — routes only, thin
│   ├── _layout.tsx                       # providers: Query, Auth, Theme, Notifications, Sentry
│   ├── +not-found.tsx
│   ├── (auth)/
│   │   ├── _layout.tsx                   # redirects to (tabs) if session exists
│   │   ├── sign-in.tsx
│   │   ├── sign-up.tsx
│   │   ├── forgot-password.tsx
│   │   └── callback.tsx                  # OAuth return
│   ├── (onboarding)/
│   │   ├── _layout.tsx                   # shown once, when target_exams is empty
│   │   ├── goal.tsx                      # target exam(s)  → profiles.target_exams
│   │   ├── level.tsx                      # preparation_level
│   │   └── notifications.tsx             # permission ask, in context
│   ├── (tabs)/
│   │   ├── _layout.tsx                   # 5 tabs, mirroring web MobileNav
│   │   ├── index.tsx                     # Home
│   │   ├── practice.tsx                  # PYQ + drills + mock tests
│   │   ├── current-affairs.tsx
│   │   ├── forms.tsx                     # Live Forms
│   │   └── profile.tsx
│   ├── exam/[slug].tsx
│   ├── pyq/
│   │   ├── [paperId]/index.tsx           # paper detail
│   │   ├── [paperId]/read.tsx            # PDF viewer
│   │   └── drill/[topicId].tsx
│   ├── test/
│   │   ├── [testId]/index.tsx            # instructions / pre-flight
│   │   ├── [testId]/attempt.tsx          # FULL SCREEN, tabs hidden, no back gesture
│   │   └── result/[attemptId].tsx
│   ├── ca/
│   │   ├── [slug].tsx
│   │   └── quiz/[quizId].tsx
│   ├── forms/[slug].tsx
│   ├── bookmarks.tsx
│   ├── settings/
│   │   ├── index.tsx
│   │   ├── notifications.tsx
│   │   └── downloads.tsx
│   └── support.tsx
│
├── src/
│   ├── features/                         # the app's real substance, by domain
│   │   ├── auth/          { api/, hooks/, components/, screens/ }
│   │   ├── attempt/       # ← the largest and most careful module
│   │   │   ├── api/       # startAttempt, fetchQuestions, submitAttempt
│   │   │   ├── engine/    # useAttemptTimer, useAnswerJournal, palette state machine
│   │   │   ├── storage/   # SQLite journal, crash recovery, sync queue
│   │   │   └── components/# QuestionCard, Palette, SectionTabs, SubmitSheet
│   │   ├── pyq/
│   │   ├── currentAffairs/
│   │   ├── forms/
│   │   ├── bookmarks/
│   │   ├── progress/
│   │   └── notifications/
│   │
│   ├── components/ui/                    # design-system primitives only
│   │   ├── Text.tsx  Button.tsx  Card.tsx  Badge.tsx
│   │   ├── Sheet.tsx  Skeleton.tsx  EmptyState.tsx  ErrorState.tsx
│   │   └── Chip.tsx  ProgressRing.tsx
│   │
│   ├── theme/
│   │   ├── tokens.ts                     # generated from shared token source
│   │   ├── typography.ts
│   │   └── useTheme.ts                   # light now, dark later — the config already anticipates it
│   │
│   ├── lib/
│   │   ├── supabase.ts                   # the single client
│   │   ├── queryClient.ts                # TanStack Query + MMKV persister
│   │   ├── storage.ts                    # MMKV instances (cache / secure / prefs)
│   │   ├── network.ts                    # NetInfo → online/offline
│   │   ├── katex.ts
│   │   ├── analytics.ts                  # telemetry, NOT scoring (web's naming is a trap)
│   │   └── logger.ts
│   │
│   └── hooks/                            # cross-feature only
│       ├── useAppState.ts
│       ├── useDebounce.ts
│       └── useSafeAreaPadding.ts
│
├── assets/  { fonts/, images/, lottie/ }
├── app.config.ts                         # env-driven; nothing hardcoded
├── eas.json                              # dev / preview / production
├── tailwind.config.js                    # extends the shared token source
└── .env.example
```

Two rules worth stating because the web app violates both and they are the main cause of its 837- and
1,461-line files:

1. **Files in `app/` are thin.** A route file composes a screen from `src/features/*`; it does not fetch, grade,
   or persist. Target under 120 lines.
2. **Business logic never lives in a component.** Timer, journal, sync, and scoring live in hooks and modules
   that can be unit-tested without rendering.

---

## F. Navigation architecture

### F.1 Tab bar — inherited from web, deliberately

`components/layout/MobileNav.tsx` already defines a five-item IA that the web team validated. Keeping it means
a student's mental model transfers between platforms for free.

| Tab | Route | Icon | Contains |
|---|---|---|---|
| Home | `/(tabs)/` | Home | Continue-where-you-left-off, today's CA, closing-soon forms, streak |
| Practice | `/(tabs)/practice` | BookOpen | Mock tests, PYQ papers, topic drills — segmented control |
| Current | `/(tabs)/current-affairs` | Newspaper | Feed-first, date jump, daily quiz |
| Forms | `/(tabs)/forms` | FileText | Live Forms, deadline-sorted, reminder toggles |
| Profile | `/(tabs)/profile` | User | Progress, bookmarks, downloads, settings |

Two changes from web's version, both justified by mobile constraints rather than preference:

- Web's "Exams" tab becomes **Practice**. `/exams` is largely an SEO directory; on mobile the student's
  intent at that tab is to *do questions*. The exam directory moves to a Home entry point and to search.
- Web's fifth tab is Dashboard-or-Login. Mobile is authenticated far more often than web, so the fifth tab is
  **Profile**, with progress inside it. Unauthenticated users see a sign-in prompt in place of content, not a
  different tab.

### F.2 Stack layering

```
Root Stack
├─ (auth)              modal-less stack, no tabs, gate: no session
├─ (onboarding)        no tabs, gate: session && target_exams is empty
├─ (tabs)              the app
│   └─ each tab pushes its own detail screens
├─ test/[id]/attempt   ← FULL SCREEN: tabs hidden, header hidden,
│                        gestureEnabled: false, Android back intercepted
├─ test/result/[id]    replaces the attempt in history (no back-into-attempt)
└─ modals              filters, reminder pickers, report-question, share
```

The attempt screen deserves its own note. Web hides its nav by string-matching the pathname
(`pathname.includes('/attempt')`). On mobile this is structural instead: the attempt is a route outside
`(tabs)`, so there is no tab bar to hide. Additionally the back gesture and the Android hardware back button
are intercepted and route to a confirm-exit sheet — otherwise a stray swipe destroys a two-hour attempt.

### F.3 Auth gating

Route groups plus a redirect in each group's `_layout`, driven by the auth context. Three states, no flicker:

- `loading` → splash held (`expo-splash-screen`), nothing rendered
- `session === null` → browsing allowed; auth-required actions push `(auth)/sign-in` with a `returnTo` param
- `session && !profile.target_exams?.length` → `(onboarding)`

Guest browsing is intentional. Web already allows anonymous reads of published content, and forcing sign-up
before a student sees a single question is the fastest way to lose them. Anything that writes requires auth.

### F.4 Deep links

Required by push notifications, so it is designed in, not retrofitted. Scheme `taiyaribook://`, plus universal
links on the web domain so a web URL opens the app when installed.

| Intent | Link |
|---|---|
| Form closing soon | `taiyaribook://forms/{slug}` |
| Today's current affairs | `taiyaribook://ca/{slug}` |
| New mock test | `taiyaribook://test/{testId}` |
| Resume attempt | `taiyaribook://test/{testId}/attempt` |
| Result | `taiyaribook://test/result/{attemptId}` |

Every notification payload carries the path it should open. Expo Router maps file paths to URLs, so this is
nearly free.

---

## G. Mobile design-system architecture

### G.1 The problem to fix first

Web has **two divergent token sets**: `tailwind.config.ts` (`brand.*`, `navy.*`, `saffron.*`) and
`app/globals.css` (`--color-primary`, `--color-accent`, …). They overlap, disagree in places, and neither is
canonical. Adding a third for mobile guarantees drift.

So: one machine-readable source, consumed by all three.

```
shared/theme/tokens.json      ← the single source of truth
   ├─→ web tailwind.config.ts   (import, replacing literals)
   ├─→ web globals.css          (generated CSS custom properties)
   └─→ mobile tailwind.config.js + src/theme/tokens.ts
```

This is the one place where touching the web app is warranted, and the change is a substitution of literals
for imports — no visual change, no behaviour change. If even that is unwanted for now, mobile can consume
`tokens.json` alone and web can adopt it later; the values are copied from web either way, so branding is
identical from launch.

### G.2 Colour

Carried over exactly from `tailwind.config.ts` and `globals.css`:

| Token | Value | Role |
|---|---|---|
| `brand.600` / `primary` | `#4f46e5` | Primary actions, active tab, links |
| `brand.700` / `primary-hover` | `#4338ca` | Pressed state |
| `brand.50` / `primary-light` | `#eef2ff` | Selected backgrounds, subtle fills |
| `secondary` | `#818cf8` | Secondary accents |
| `accent` / `saffron.500` | `#f59e0b` | Highlights, streaks, "new" |
| `live` | `#e11d48` | Live/urgent — deadline badges |
| `background` | `#f8fafc` | Screen background |
| `surface` | `#ffffff` | Cards |
| `foreground` | `#0f172a` | Primary text |
| `muted` | `#64748b` | Secondary text |
| `border` | `#e2e8f0` | Dividers |
| `navy.900` | `#0f172a` | Dark surfaces, footer |

Semantic aliases on top, so screens never reference a hex or a scale number: `text.primary`,
`text.secondary`, `text.inverse`, `bg.screen`, `bg.card`, `bg.raised`, `border.subtle`,
`state.{success,warning,danger,info}`.

The five palette states from `globals.css` become tokens too, since the attempt screen depends on them and
they must match web exactly:

| State | Colour |
|---|---|
| Not visited | `#f1f5f9` |
| Not answered | `#ef4444` |
| Answered | `#10b981` |
| Marked for review | `#8b5cf6` |
| Answered + marked | `#8b5cf6` with a green dot |

Note for implementation: web renders the dot with a `::after` pseudo-element, which does not exist in RN. Use
an absolutely-positioned `View`.

**Dark mode:** `darkMode: 'class'` is configured on web but unimplemented. Mobile should build tokens as a
light/dark pair from day one — retrofitting theming later is expensive — while shipping only light in v1. A
study app used at night has a real case for dark mode; it just isn't a launch blocker.

### G.3 Typography

Web declares `fontFamily.sans = ["var(--font-inter)", ...]` but **`--font-inter` is never defined** — there is
no `next/font` call anywhere in the codebase. The site is actually rendering the system stack. Mobile should
not replicate an accident.

Recommendation: load **Inter** properly via `expo-font` (400/500/600/700) and fix the web `next/font/google`
declaration in the same change, so both platforms genuinely use the intended typeface. If a decision is made
against Inter, mobile uses the platform stack (SF Pro / Roboto) — which is the honest reading of current
behaviour and also the best-performing option.

Scale (mobile-tuned, larger base than web's 14px habit — 16px minimum for body text so students can read
question stems without zooming):

| Token | Size / line-height | Weight | Use |
|---|---|---|---|
| `display` | 32 / 38 | 700 | Score reveal, big numbers |
| `h1` | 24 / 30 | 700 | Screen titles |
| `h2` | 20 / 26 | 600 | Section headers |
| `h3` | 17 / 24 | 600 | Card titles |
| `body` | 16 / 24 | 400 | **Question text, article body** |
| `bodyStrong` | 16 / 24 | 500 | Options, emphasis |
| `caption` | 14 / 20 | 400 | Metadata |
| `micro` | 12 / 16 | 500 | Badges, timestamps |
| `mono` | 16 / 22 | 500 | Timer, numerics |

One rule: **all text goes through `<Text>` from `components/ui`, never React Native's `Text` directly.** That
is what makes the scale enforceable and font scaling controllable (`allowFontScaling` capped at ~1.3 on the
attempt screen, where an unbounded system font size breaks the palette layout).

### G.4 Spacing, radius, elevation

4px base: `xs 4, sm 8, md 12, lg 16, xl 24, 2xl 32, 3xl 48`. Screen gutter 16.

Radius: `sm 8, md 12, lg 16, xl 20, full 999`. Web's cards read as 12–16; keep that.

Elevation: web's `.clay-card` (layered shadow, `translateY(-2px)` on hover) and `.glass-card`
(`backdrop-filter: blur(12px)`) do not translate. Hover does not exist on touch, and `backdrop-filter` has no
RN equivalent (`expo-blur` is close but costs real GPU time on Android). Define three flat elevation levels
instead — `flat`, `raised`, `overlay` — implemented with `shadowColor/shadowOpacity/shadowRadius` on iOS and
`elevation` on Android. Use blur sparingly, if at all.

**Touch targets: 44×44 minimum**, everywhere, no exceptions. Web's `MobileNav` uses `min-h-[48px]`, which is
already right; the palette buttons on the attempt screen will need care to stay above 44 while fitting a
readable grid.

### G.5 Question rendering — the hardest component

Web does `katex.renderToString(latex)` then `dangerouslySetInnerHTML`. Neither exists in RN. Options, ranked:

1. **Pre-render at ingest.** When an admin saves a question, render its math to SVG server-side and store it
   alongside the source. Both clients then display an image. Fastest runtime, no per-question parser, works in
   a virtualised list, and it fixes web's per-render KaTeX cost too. Requires an admin-side change.
2. **`react-native-math-view`.** No backend change; adds a native dependency and some layout fiddliness with
   inline math.
3. **One `WebView` per question.** Correct rendering, unacceptable performance — do not put a WebView in a
   `FlatList`.

Recommendation: option 2 for Phase 2 to unblock, option 1 as the durable answer once the admin flow can be
touched. Decide before the attempt runner is built, because `QuestionCard` is used by every practice surface.

### G.6 Component inventory for v1

Primitives: `Text`, `Button` (primary/secondary/ghost/danger, with a real pressed state), `Card`, `Badge`,
`Chip`, `Divider`, `Avatar`, `ProgressRing`, `Skeleton`, `EmptyState`, `ErrorState`, `Sheet`, `Toast`.

Domain: `QuestionCard`, `OptionRow`, `QuestionPalette`, `TimerPill`, `SectionTabs`, `TestCard`, `PaperCard`,
`ArticleCard`, `FormCard` (with deadline badge), `StatTile`, `ScoreTrendChart`, `SubjectBreakdownList`,
`BookmarkButton`, `StreakStrip`.

Every list-bearing screen ships all four states — loading skeleton, empty, error-with-retry, and content.
Web is missing empty and error states in most places, and on mobile a blank screen with no retry is the single
most common one-star review.

---

## H. Data-fetching and caching strategy

### H.1 Why a caching layer is non-negotiable

Web fetches with `useEffect` + `Promise.all` on every mount, with no cache. Navigate away and back and it all
refetches. On a metered Indian mobile connection that is both slow and expensive, and it makes the app feel
broken on a train.

**TanStack Query v5**, with an MMKV-backed persister so the cache survives app restarts.

### H.2 Query keys

```ts
['exams']
['exam', slug]
['mockTests', { examId, difficulty, page }]
['test', testId]
['attemptQuestions', attemptId]      // via RPC, no answer key
['attempt', attemptId]
['pyqPapers', { examId, year, page }]
['pyqQuestions', paperId, page]
['currentAffairs', { date, category, page }]
['caArticle', slug]
['liveForms', { category, status, page }]
['liveForm', slug]
['bookmarks', userId, contentType]
['progress', userId]                  // one row from user_performance_summary
['profile', userId]
```

### H.3 Staleness policy — chosen per data type, not globally

| Data | `staleTime` | `gcTime` | Reasoning |
|---|---|---|---|
| Exams, subjects, topics | 24 h | 7 d | Effectively static reference data |
| Mock test catalog | 30 min | 24 h | New tests appear occasionally |
| Test structure (`['test', id]`) | 1 h | 7 d | Immutable once published |
| Attempt questions | `Infinity` | until submit | Must never refetch mid-attempt |
| PYQ papers | 6 h | 7 d | Archival |
| Current affairs list | 15 min | 24 h | Daily publishing |
| CA article | 6 h | 7 d | Rarely edited after publish |
| Live forms | 15 min | 24 h | **Deadline-sensitive — the shortest window** |
| Bookmarks | 0 | 24 h | User-owned, must feel instant |
| Progress | 0 | 24 h | Changes on every submit |
| Profile | 5 min | 24 h | |

`refetchOnReconnect: true` globally; `refetchOnWindowFocus` is a web concept — replace with an `AppState`
listener that invalidates deadline-sensitive keys on foreground.

### H.4 Pagination

The codebase contains exactly one `.range()` call. Everything else loads whole tables and filters in
JavaScript. That must not cross over.

`useInfiniteQuery` + `.range(from, to)` on every list. Page size 20 for content lists, 10 for heavy rows.
Filters and sorts move into the query (`.eq`, `.ilike`, `.order`), never a client-side `useMemo` over a
partial page — with pagination, client-side filtering silently returns wrong results, which is worse than
being slow.

### H.5 Selective column projection

Web frequently does `select('*, question:questions(*, options:question_options(*))')`. On a list screen this
pulls explanation text and answer keys the UI never displays.

Mobile always names its columns. For lists, the minimum needed to render a card. For attempt questions,
whatever the RPC returns and nothing more. Concretely: a 100-question test payload drops from roughly
300–400 KB to under 100 KB, which is the difference between a 4-second and a sub-second start on 3G.

### H.6 Mutations

Optimistic updates for bookmarks and reminder toggles — the two places where latency is felt as jank.
Everything else is a plain mutation with `invalidateQueries`. Attempt submission is special: it goes through
the sync queue (§K.3), never a bare `mutate` that can be lost when the network drops at the worst moment.

---

## I. Authentication strategy

### I.1 Client configuration

```ts
// mobile/src/lib/supabase.ts
import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';

export const supabase = createClient(URL, ANON_KEY, {
  auth: {
    storage: secureAuthStorage,   // SecureStore for the token, MMKV for the rest
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,    // no browser URL to parse
    flowType: 'pkce',             // required for native OAuth
  },
});
```

Three deliberate differences from web: `createClient` not `createBrowserClient` (no cookies, no `document`),
`detectSessionInUrl: false`, and PKCE for the OAuth flow.

`URL` and `ANON_KEY` come from `app.config.ts` `extra`, populated from EAS environment variables. **No
hardcoded fallbacks** — `lib/supabase/client.ts` and `middleware.ts` both embed the literal project URL and
anon key as fallbacks today. In a distributed binary that pattern removes any ability to rotate.

Also required: `supabase.auth.startAutoRefresh()` / `stopAutoRefresh()` driven by `AppState`, or tokens go
stale while backgrounded and the first action after resume fails.

### I.2 What must be removed before shipping

| Web behaviour | Mobile posture |
|---|---|
| `DEMO_CREDENTIALS` with a working admin email + password in the client bundle, and a one-tap login button on the admin denial screen | **Must not exist.** A shipped binary is decompilable. Remove from web in the same change and rotate the password. |
| `isAdmin = role === 'admin' \|\| email.includes('admin')` | Never. Any address containing "admin" grants the client-side admin UI. |
| `fetchProfile` self-assigning `role` and upserting the profile | Never. Role is server-assigned; the client reads it. |
| Client-side admin gating | Not applicable — no admin surface in the student app. |

### I.3 Session lifecycle

| Event | Behaviour |
|---|---|
| Cold start | Splash held while `getSession()` resolves from SecureStore. No auth flash. |
| Token refresh | Automatic; `onAuthStateChange` updates context. |
| Refresh failure | Clear session, clear user-scoped cache, route to sign-in with a returnTo. |
| Sign-out | Clear SecureStore, `queryClient.clear()`, wipe the local attempt journal. |
| Sign-out mid-attempt | Blocked behind a confirm; the journal is submitted or explicitly discarded first. |
| Backgrounded | `stopAutoRefresh()`; on foreground, `startAutoRefresh()` then reconcile any live attempt deadline. |

### I.4 Google OAuth

`expo-auth-session` + `WebBrowser.openAuthSessionAsync`, scheme `taiyaribook://`, redirect
`taiyaribook://auth/callback`, PKCE, then `exchangeCodeForSession`.

Prerequisite: web's `loginWithGoogle` currently redirects to `${window.location.origin}/auth/callback`, **a
route that does not exist** — so Google sign-in is broken on web today. One shared, working callback fixes
both. Sign in with Apple is required by App Store policy if any third-party sign-in is offered, so budget it
for the iOS submission.

### I.5 Authorization

RLS is the whole authorization model and will remain so. The mobile app adds no new privilege surface. The
existing user-data policies are, however, too permissive to expose to a mobile client — `test_answers` is
`FOR ALL USING (true)`, `test_attempts` UPDATE is `USING (true)`, four policies carry
`OR auth.uid() IS NULL`, `support_requests` SELECT is `USING (true)`, and the `profiles` UPDATE policy has no
`WITH CHECK`, which permits a user to set their own `role` to `admin`.

These are **tightened, never loosened** — see `05-backend-remediation.md`. They must be fixed before a public
mobile launch, because an app binary hands every user the anon key and a REST endpoint.

---

## J. Supabase integration strategy

### J.1 Rules

1. One project. No mirror, no second schema, no BFF.
2. `supabase/migrations/` is the only source of schema truth. Anything that exists only in the live database
   gets back-filled into a migration first (five tables currently qualify — see the audit).
3. Mobile adds no table it does not need. New tables for v1: `push_tokens`, `notification_preferences`, and
   `attempt_answer_journal` *(local SQLite only — not a server table)*.
4. New logic goes into RPCs used by both clients, so it exists once.
5. No service-role key in the app. Ever. Anything needing it runs in an Edge Function.

### J.2 New database objects

```sql
-- Device push tokens
create table public.push_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  expo_push_token text not null,
  platform text not null check (platform in ('ios','android')),
  device_id text,
  app_version text,
  last_seen_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (user_id, expo_push_token)
);
alter table public.push_tokens enable row level security;
create policy "own tokens" on public.push_tokens
  for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Per-user notification preferences
create table public.notification_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  form_deadlines boolean not null default true,
  daily_current_affairs boolean not null default true,
  new_mock_tests boolean not null default true,
  practice_reminder boolean not null default false,
  practice_reminder_time time,
  quiet_hours_start time default '22:00',
  quiet_hours_end   time default '07:00',
  updated_at timestamptz not null default now()
);
alter table public.notification_preferences enable row level security;
create policy "own prefs" on public.notification_preferences
  for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
```

Both follow the correct pattern — scoped to `authenticated`, `auth.uid() = user_id`, and a `WITH CHECK` that
matches the `USING` clause. Deliberately unlike the existing user-data policies.

Additionally: `test_attempts` needs `deadline_at timestamptz` and a `server_scored boolean` so a scorecard can
be trusted, and `attempt_id` needs an index on `test_answers` if one is missing.

### J.3 RPC contracts

```
start_test_attempt(p_test_id uuid)
  → { attempt_id uuid, deadline_at timestamptz, total_questions int, sections jsonb }
  security definer; enforces per-user attempt limits; sets deadline_at = now() + duration

get_attempt_questions(p_attempt_id uuid)
  → questions WITHOUT correct_option or explanation
  security definer; verifies the attempt belongs to auth.uid() and is unsubmitted

submit_test_attempt(p_attempt_id uuid, p_answers jsonb)
  → { score, total_marks, correct, incorrect, unattempted, accuracy, percentage,
      section_breakdown jsonb, percentile, rank }
  security definer; idempotent on attempt_id; grades server-side;
  rejects submission after deadline_at + grace; refreshes user_performance_summary

touch_streak() → { streak_count int, longest_streak int }
  Asia/Kolkata day boundaries
  (profiles has streak_count and last_active_date; longest_streak is a new column)

get_attempt_percentile(p_attempt_id uuid) → { percentile, rank, cohort_size }
  real numbers from test_attempts for that test_id, or nulls if the cohort is too small
```

Every function: `SECURITY DEFINER` **with `SET search_path = public, pg_temp`**. The existing `is_admin()` is
`SECURITY DEFINER` without a pinned `search_path`, which is a known Postgres hardening gap; fix it while
adding the new ones.

`submit_test_attempt` being **idempotent** is essential on mobile — a submit that times out and retries must
not double-write or return a different score.

### J.4 Storage

All three buckets (`documents`, `question-assets`, `public-assets`) are `public = true` today, so any
document's URL is universally readable and nothing can ever be gated. `public-assets` additionally has no
write policy at all, so uploads to it fail.

For mobile:

| Bucket | Change | Access |
|---|---|---|
| `question-assets` | Stays public | Question images — public read is fine and CDN-cacheable |
| `public-assets` | Stays public; **add the missing admin write policy** | Logos, thumbnails |
| `documents` | **Becomes private** | PYQ PDFs and study material via signed URLs |

Signed URLs (1-hour expiry), fetched on demand and cached in `expo-file-system` under a stable key. Once
cached, no re-download and no re-signing. This is the mechanism that makes gated content possible at all, and
it is a prerequisite for anything paid later.

### J.5 Realtime

Not in v1. Nothing in the product needs sub-second push, and a persistent socket costs battery. Revisit only
if live leaderboards or live tests are built.

---

## K. Offline strategy

Scope, as agreed: **cache reads, and never lose an in-progress attempt.** No full offline course downloads.

### K.1 Read cache

TanStack Query's cache persisted to MMKV, restored on launch. Effect: a student who opens the app on the
Metro sees yesterday's current affairs, their form list, their test catalog, and their progress immediately,
with a quiet "offline — showing saved content" banner and a refresh on reconnect.

Cache what is cheap and useful: list pages, article bodies already read, test metadata, progress summary,
bookmarks. Do not cache attempt questions across sessions beyond a live attempt.

### K.2 Attempt durability — the part that actually matters

A student losing a 180-minute attempt is the worst thing this app can do. Three layers:

1. **Journal every interaction to SQLite immediately.** One row per answer event
   `(attempt_id, question_id, selected_option, marked, updated_at, synced)`. Synchronous-ish, tiny writes;
   never serialise the whole answer map (which is what web does, once per second, and what will jank on
   Android).
2. **Debounced sync to `test_answers`** every ~10 s or 5 changes when online. Server-side progress means a
   student can lose the phone entirely and resume on another device.
3. **Deadline anchored to the server.** `deadline_at` comes from `start_test_attempt`. The UI computes
   remaining time from wall clock, reconciles on every foreground, and auto-submits from the journal if the
   deadline has passed while the app was closed.

On relaunch, if an unsubmitted attempt exists in the journal, offer "Resume test — 47:12 remaining", or
auto-submit with an explanation if the deadline has passed.

This also fixes web's live bug where the countdown effect's stale closure submits a score of **0** on timeout.
Mobile must never inherit that; server-side grading of the journal removes the failure mode entirely.

### K.3 Sync queue

A small durable queue in SQLite for writes that must not be lost: attempt submissions, answer batches,
bookmark toggles, quiz results. Exponential backoff, retry on `NetInfo` reconnect, idempotency key per item.
Attempt submission is the only item allowed to block UI, and even then only behind a "Submitting… don't close
the app" state with a fallback to background retry.

### K.4 Explicit non-goals for v1

No offline PDF course bundles beyond the read-through cache; no offline writes for profile edits; no
conflict-resolution UI. Each adds meaningful complexity for a small slice of value, and the agreed scope
excludes them.

---

## L. Push notification architecture

This is the strongest single justification for the app existing. Web has no notification capability at all,
and the product's content is inherently time-critical.

### L.1 Mechanism

`expo-notifications` → Expo Push Service → APNs/FCM. Fan-out from a **Supabase Edge Function** (the one place
the service-role key legitimately lives), triggered either by `pg_cron` or by a database trigger enqueueing a
job.

```
publish event ──► pg_cron / trigger
                     │
                     ▼
        Edge Function: build audience
        • join push_tokens × notification_preferences × profiles.target_exams
        • honour quiet hours (Asia/Kolkata)
        • batch 100 per request
                     │
                     ▼
             Expo Push Service ──► device ──► deep link
                     │
                     ▼
        prune tokens returning DeviceNotRegistered
```

### L.2 Notification types

| Type | Trigger | Targeting | Local or remote |
|---|---|---|---|
| Form deadline | T-7d / T-3d / T-1d before `application_last_date` | Users who bookmarked it | **Local** — scheduled on bookmark, works offline, zero server cost |
| New form in your category | Insert into `live_forms` | `profiles.target_exams` ∩ `live_forms.category` | Remote |
| Today's current affairs | Daily, ~07:00 IST | Opted-in users | Remote |
| New mock test | Insert into `mock_tests` | Matching target exams | Remote |
| Practice reminder | User-chosen time | Self | **Local**, repeating |
| Streak at risk | ~20:00 IST, no activity today | Self | **Local**, evaluated on device |
| Attempt abandoned | 1 h after an unsubmitted attempt | Self | Local |
| Result ready | On server scoring | Self | Remote |

Prefer local notifications wherever the device already knows enough. They work offline, cost nothing, respect
privacy, and cannot be delayed by a fan-out backlog.

### L.3 Permission and preference discipline

Never ask on first launch. Ask **in context**, at the moment it obviously pays off — when a student bookmarks
a form with a closing date, or completes their first practice session. Explain the value in one line before
the OS dialog appears; a declined iOS permission is expensive to recover.

Every category is individually toggleable in settings, quiet hours default to 22:00–07:00 IST, and there is a
single master switch. Over-notifying is the fastest route to an uninstall in this category.

### L.4 Android 13+ and iOS specifics

Android 13 requires runtime `POST_NOTIFICATIONS`; define channels (`deadlines`, `content`, `reminders`) so
users can tune them in system settings. iOS needs an APNs key on the EAS account, and provisional
authorization is worth considering for the low-stakes content channels.

---

## M. Performance strategy

### M.1 Targets

| Metric | Target |
|---|---|
| Cold start to interactive | < 2.5 s on a mid-range Android (Snapdragon 6-series, 4 GB) |
| Warm start | < 1 s |
| Tab switch | < 100 ms, no spinner if cached |
| Attempt screen: question → question | < 100 ms |
| List scroll | 60 fps, no blank cells |
| Attempt memory ceiling | < 200 MB for a 200-question test |
| APK size | < 30 MB |

### M.2 What the audit says to avoid

The web app's performance problems are structural, and all of them are avoidable rather than inherited:

- **No pagination.** Every list is virtualised and paginated from day one.
- **`select('*')` with nested embeds.** Named columns only.
- **Aggregation in the client.** The dashboard currently fetches 10 attempts plus roughly a thousand answer
  rows and aggregates in JavaScript. Mobile reads one row from `user_performance_summary` — a table that
  already exists and is entirely unused.
- **Whole-table filtering in `useMemo`.** Filters go in the query.
- **Per-second full-state serialisation.** The journal writes deltas.
- **Re-rendering everything on every keystroke.** Debounced inputs, `React.memo` on list rows, stable
  callbacks.

### M.3 Mobile-specific work

Hermes with the new architecture; `FlashList` for long lists with `estimatedItemSize`; `expo-image` with
`contentFit`, placeholders, and memory-disk caching; lazy-load the PDF viewer, chart library, and math
renderer so they are not in the initial bundle; `InteractionManager` for post-navigation work; `react-native-reanimated`
for anything animated so it runs on the UI thread; and a hard rule that the attempt screen renders **one
question at a time**, not a virtualised list of all of them — palette state lives in a reducer, not in
per-question component state.

### M.4 Measurement

Ship with Sentry performance tracing on cold start, screen transitions, and attempt submit. Add a synthetic
"200-question test on a throttled 3G connection" test to the release checklist — the current test payloads are
seed-sized, so the first real content library will be the first honest performance test.

---

## N. Security considerations

### N.1 The core statement

RLS is the entire security model, and a mobile app makes that model's weaknesses materially more dangerous:
the anon key ships in the binary, the REST endpoint is directly reachable, and the client runtime belongs to
the user. **Nothing in this plan weakens a policy.** Several items tighten policies that are currently
permissive, which is a prerequisite for launch rather than a nice-to-have.

### N.2 Must be fixed before public mobile launch

Detail and SQL in `05-backend-remediation.md`; summarised here because they gate the release:

| # | Issue | Consequence |
|---|---|---|
| 1 | `profiles` UPDATE policy has `USING (auth.uid() = id)` and **no `WITH CHECK`**, no column restriction | Any signed-in user can `update({ role: 'admin' })` on their own row and become an admin — which, via `is_admin()`, grants write access to every content table |
| 2 | `test_answers` is `FOR ALL USING (true)` | Any client can read, modify, or delete **every user's** answers |
| 3 | `test_attempts` UPDATE is `USING (true)`, INSERT `WITH CHECK (true)` | Any client can rewrite anyone's score |
| 4 | `OR auth.uid() IS NULL` on four policies | Written to enable anonymous use; actually grants anonymous access to all rows |
| 5 | `support_requests` SELECT is `USING (true)` | Names, emails, and message bodies readable by anyone |
| 6 | `DEMO_CREDENTIALS` (live admin email + password) in the client bundle | Full admin compromise from a decompiled binary |
| 7 | `email.includes('admin')` as an admin check | Trivial client-side admin UI access |
| 8 | Answer keys readable via `select('*')`; grading client-side | Assessment integrity is unenforceable |
| 9 | Hardcoded project URL and anon key as code fallbacks | Cannot rotate credentials |
| 10 | `documents` bucket public | No content can ever be gated |
| 11 | `is_admin()` is `SECURITY DEFINER` without `SET search_path` | Search-path hardening gap |

Items 1–7 are P0. They are all pre-existing web issues; mobile does not create them, but it does make them
much cheaper to exploit and much more expensive to have exploited.

### N.3 Mobile-specific hardening

Refresh token in `expo-secure-store` (Keychain/Keystore), never plain `AsyncStorage`. No secrets in the JS
bundle beyond the anon key, which is public by design. Certificate pinning is worth considering for the
Supabase host but is not a v1 blocker. Optional biometric app lock. Jailbreak/root detection only as
telemetry, never as a hard gate. Redact tokens, emails, and answer payloads from Sentry breadcrumbs. Disable
screenshots on the attempt screen (`FLAG_SECURE` on Android) as a modest anti-leak measure — treat it as
friction, not protection. And a real privacy policy plus an account-deletion path, both of which the stores
now require.

---

## O. Android and iOS considerations

### O.1 Android

Android is the priority platform: the audience is overwhelmingly Android, frequently on 3–6 GB mid-range
devices.

- `minSdkVersion` 24 realistically; test on a genuinely low-end device, not just an emulator.
- Hardware back button must be handled explicitly on the attempt screen and on modal sheets.
- Runtime `POST_NOTIFICATIONS` on 13+; notification channels.
- Keyboard: `windowSoftInputMode` and `KeyboardAvoidingView` behave differently from iOS; the sign-in and
  support forms need real device testing.
- Aggressive OEM battery managers (Xiaomi, Oppo, Vivo) kill background work — another reason the timer must
  never depend on a running JS interval.
- Scoped storage: PDF caching goes through `expo-file-system` app directories, not external storage.
- Ship an App Bundle; enable Proguard/R8 for release.
- Test on a small screen (5.5", 720p) — the palette grid is the layout most likely to break.

### O.2 iOS

- Sign in with Apple is mandatory if Google sign-in is offered.
- App Tracking Transparency if any analytics SDK collects an advertising identifier — prefer one that does not.
- Background execution is limited to seconds; nothing may depend on it.
- Safe areas: notch and home indicator. Web already does
  `pb-[calc(0.35rem+env(safe-area-inset-bottom,0px))]` in `MobileNav`; the RN equivalent is
  `react-native-safe-area-context`.
- Review risk to pre-empt: a "study material" app that links out to government sites and PDFs can attract
  minimum-functionality or IP scrutiny. Have a reviewer note ready, and ensure PYQ content provenance is
  defensible.
- Store metadata needs a privacy manifest and accurate data-collection disclosures.

### O.3 Shared

One codebase, platform differences isolated in `Platform.select` at the primitive layer only — never sprinkled
through screens. `expo-updates` for JS-only fixes without a review cycle, with a version-gating strategy so an
OTA update never lands on an incompatible native build. Three EAS profiles: `development` (dev client),
`preview` (internal testers, TestFlight / internal track), `production`.

---

Continues in `04-roadmap-and-risks.md` (development phases, risks) and `05-backend-remediation.md` (the
security work that gates launch).
