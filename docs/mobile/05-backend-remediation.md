# Backend Remediation — Phase 0

**Purpose.** These are the fixes that must land before a public mobile launch. Every one of them is a security
or correctness defect that exists in the web application today; none of them exists to make mobile development
easier. The reason they are gathered here is that a mobile binary changes their severity: the anon key ships to
every device, the PostgREST endpoint is directly reachable, and the client runtime belongs to the user.

**Every change in this document tightens the security model. Nothing here loosens a policy.**

Where a change would alter web behaviour, that is called out explicitly so it can be tested on staging first.
That is also why §0.6 (make the migration set reproducible) is a prerequisite for the rest: right now there is
no environment in which to safely test any of this.

Schema facts below were read from `supabase/migrations/`. Items marked **[UNVERIFIED]** could not be confirmed
from the repository because they depend on the live database.

---

## 0.1 — P0: `profiles` allows self-escalation to admin

### The defect

```sql
-- 20260826_init_taiyaribook.sql
CREATE POLICY "Users update own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);
```

No `WITH CHECK`, and no column restriction. Any authenticated user can run:

```
PATCH /rest/v1/profiles?id=eq.<own-id>   { "role": "admin" }
```

`public.is_admin(uuid)` then returns true for them, which grants `FOR ALL` write access to every content table
hardened in `20260826_admin_rls_security.sql` — exams, questions, question options, mock tests, current
affairs, study materials, PYQ papers, and support requests. One PATCH from any signed-up account is full
content compromise.

This is the single most urgent item in the audit.

### The fix

Two independent layers, because RLS `WITH CHECK` cannot compare against the previous row value.

**Layer 1 — column-level privileges.** Postgres checks these before RLS, so the `role` column becomes
unwritable by ordinary clients regardless of policy.

```sql
REVOKE UPDATE ON public.profiles FROM authenticated, anon;

GRANT UPDATE (
  name, avatar_url, preferred_language, target_exams,
  preparation_level, updated_at
) ON public.profiles TO authenticated;
```

Note what is deliberately excluded: `role` (privilege), `email` (identity — belongs to `auth.users`),
`streak_count` and `last_active_date` (server-owned, see §0.7), `id`, `created_at`.

**Layer 2 — a defensive trigger**, so the invariant holds even if a future migration re-grants the column.

```sql
CREATE OR REPLACE FUNCTION public.prevent_role_self_escalation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role THEN
    -- Only an existing admin may change a role; never via a self-update.
    IF NOT public.is_admin(auth.uid()) OR auth.uid() = OLD.id THEN
      RAISE EXCEPTION 'role cannot be modified by this user';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_role_self_escalation ON public.profiles;
CREATE TRIGGER trg_prevent_role_self_escalation
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_role_self_escalation();
```

**Layer 3 — restate the policy with a matching `WITH CHECK`.**

```sql
DROP POLICY IF EXISTS "Users update own profile" ON public.profiles;
CREATE POLICY "Users update own profile" ON public.profiles
  FOR UPDATE TO authenticated
  USING  (auth.uid() = id)
  WITH CHECK (auth.uid() = id);
```

`FOR UPDATE TO authenticated` also removes `anon` from the policy's scope, which it should never have had.

### Effect on the web app

`AuthContext.fetchProfile` currently upserts a profile with a client-chosen `role`. That upsert's UPDATE path
will now fail. It must be removed anyway (§0.4) — profiles should be created by a trigger on `auth.users`, not
by the client:

```sql
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, name, avatar_url)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'name', NEW.raw_user_meta_data->>'full_name'),
    NEW.raw_user_meta_data->>'avatar_url'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
```

The `role` column keeps its `DEFAULT 'user'`, so a new profile can never start privileged. Promotion happens
through the Supabase dashboard or a SQL console — appropriate for an operation this consequential.

**Before deploying:** audit existing rows for unexpected admins.

```sql
SELECT id, email, role, created_at FROM public.profiles WHERE role <> 'user';
```

---

## 0.2 — P0: attempts and answers are world-readable and world-writable

### The defect

```sql
CREATE POLICY "Users read own test_attempts"   ON test_attempts FOR SELECT USING (auth.uid() = user_id OR auth.uid() IS NULL);
CREATE POLICY "Users insert own test_attempts" ON test_attempts FOR INSERT WITH CHECK (true);
CREATE POLICY "Users update own test_attempts" ON test_attempts FOR UPDATE USING (true);
CREATE POLICY "Users manage test_answers"      ON test_answers  FOR ALL    USING (true);
```

Three separate problems:

1. `OR auth.uid() IS NULL` was presumably written to let anonymous visitors use the product. What it actually
   does is grant **every anonymous request access to every row**, because `auth.uid()` is null for exactly
   those requests. The intent was permissive-for-guests; the effect is a full table read for anyone with the
   anon key — which every installed app will contain.
2. `FOR UPDATE USING (true)` lets any client rewrite any user's score, on any attempt.
3. `FOR ALL USING (true)` on `test_answers` with no `WITH CHECK` permits reading, altering, and **deleting**
   every user's answers.

The same `OR auth.uid() IS NULL` pattern appears on `bookmarks` and `user_performance_summary`.

### The fix

```sql
-- test_attempts
DROP POLICY IF EXISTS "Users read own test_attempts"   ON public.test_attempts;
DROP POLICY IF EXISTS "Users insert own test_attempts" ON public.test_attempts;
DROP POLICY IF EXISTS "Users update own test_attempts" ON public.test_attempts;

CREATE POLICY "attempts_select_own" ON public.test_attempts
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "attempts_insert_own" ON public.test_attempts
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

CREATE POLICY "attempts_update_own_in_progress" ON public.test_attempts
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id AND status = 'in_progress')
  WITH CHECK (auth.uid() = user_id);

-- test_answers, scoped through the parent attempt
DROP POLICY IF EXISTS "Users manage test_answers" ON public.test_answers;

CREATE POLICY "answers_select_own" ON public.test_answers
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.test_attempts a
    WHERE a.id = test_answers.attempt_id AND a.user_id = auth.uid()
  ));

CREATE POLICY "answers_write_own_in_progress" ON public.test_answers
  FOR INSERT TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.test_attempts a
    WHERE a.id = test_answers.attempt_id
      AND a.user_id = auth.uid()
      AND a.status = 'in_progress'
  ));

CREATE POLICY "answers_update_own_in_progress" ON public.test_answers
  FOR UPDATE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.test_attempts a
    WHERE a.id = test_answers.attempt_id
      AND a.user_id = auth.uid()
      AND a.status = 'in_progress'
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.test_attempts a
    WHERE a.id = test_answers.attempt_id AND a.user_id = auth.uid()
  ));

-- No DELETE policy: answers are an audit trail. Deletion cascades from the attempt.
```

`status = 'in_progress'` in the `USING` clause is what makes a submitted attempt immutable — a student cannot
reopen a graded attempt and change their answers.

```sql
-- bookmarks
DROP POLICY IF EXISTS "Users manage bookmarks" ON public.bookmarks;
CREATE POLICY "bookmarks_own" ON public.bookmarks
  FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- performance summary: read-only to the owner; written by SECURITY DEFINER functions only
DROP POLICY IF EXISTS "Users read own performance_summary" ON public.user_performance_summary;
CREATE POLICY "summary_select_own" ON public.user_performance_summary
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
```

### Effect on the web app

This is the change most likely to break something. The web app inserts attempts and answers directly from the
browser and relies on the permissive policies, including for anonymous users. Two consequences:

- **Anonymous attempts stop working.** They should: an attempt with `user_id` null cannot be shown to anyone,
  and `test_attempts.user_id` is `NOT NULL` anyway, so anonymous inserts were already failing. Confirm on
  staging.
- **Direct client writes to `test_answers` still work while an attempt is in progress**, which is what the sync
  path in §K.3 needs. Only cross-user access and post-submission tampering are removed.

Test the full web attempt flow on staging against these policies before promoting.

---

## 0.3 — P0: support requests leak personal data

### The defect

```sql
CREATE POLICY "Users read own support_requests" ON public.support_requests FOR SELECT USING (true);
```

The policy name says "own"; the predicate says "everyone". `support_requests` holds `name`, `email`, and a
free-text `message`. Anyone with the anon key can read all of it.

### The fix

```sql
DROP POLICY IF EXISTS "Users read own support_requests" ON public.support_requests;

CREATE POLICY "support_select_own" ON public.support_requests
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users insert support_requests" ON public.support_requests;
CREATE POLICY "support_insert" ON public.support_requests
  FOR INSERT TO anon, authenticated
  WITH CHECK (user_id IS NULL OR auth.uid() = user_id);
```

Anonymous submission is preserved (the contact form allows it), but nobody can read anyone else's ticket. The
existing admin policy from `20260826_admin_rls_security.sql` continues to give staff full access.

Apply the same review to `question_reports`. **[UNVERIFIED — confirm its current SELECT policy against the live
DB; the init migration and the admin migration disagree about what exists.]**

---

## 0.4 — P0: credentials and role logic in the client bundle

Four code changes, all in the web app, all mandatory before a mobile binary ships because the mobile app would
inherit them via shared code and because the exposure is already live.

| Location | Change |
|---|---|
| `lib/context/AuthContext.tsx:25-34` | Delete `DEMO_CREDENTIALS` entirely. It contains a working admin email and password, and the comment above it confirms these are live Supabase Auth accounts. |
| `app/admin/layout.tsx` (denial screen) | Remove the one-tap demo-admin login button. |
| `lib/context/AuthContext.tsx:254` and `middleware.ts:51` **and** `middleware.ts:71` | `isAdmin` becomes `profile?.role === 'admin'`. Delete the `email?.includes('admin')` clause — it appears in three places, and any address containing "admin" currently passes. |
| `lib/context/AuthContext.tsx:42-83` (`fetchProfile`) | Delete the client-side `role` assignment (line 61) and the `upsert` (lines 70-74). Profiles are created by the trigger in §0.1. |
| `lib/context/AuthContext.tsx:186` (`signupWithEmail`) | Also self-assigns `role` — into `auth.users` metadata this time. Remove; `raw_user_meta_data` must never be trusted for privilege. |

Then **rotate the exposed admin password** in Supabase Auth. It has been in a public client bundle; treat it as
compromised.

Note that removing the `email.includes('admin')` fallback is not merely hygiene: combined with §0.1's trigger,
`role` becomes the single, server-owned source of admin truth.

---

## 0.5 — P1: hardcoded credentials as code fallbacks

`middleware.ts` and `lib/supabase/client.ts` both do:

```ts
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://fgeynvegdligvuqwprks.supabase.co';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOi...';
```

The anon key is public by design, so this is not a secret leak. The problem is operational: the project can
never be rotated, and staging silently talks to production whenever an env var is missing — which is exactly
the failure mode that makes §0.6 dangerous to attempt.

```ts
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
if (!url || !key) throw new Error('Supabase env vars are not configured');
```

Fail fast. The mobile app follows the same rule with values from `app.config.ts` `extra`, populated by EAS
environment variables.

---

## 0.6 — P1: the migration set does not reproduce the live database

This is the quietest item in the audit and the one that blocks everything else, because without it there is no
environment in which to test §0.1–0.3 safely.

Two problems:

1. **Five tables are referenced by application code but created by no migration:** `practice_sets` (10
   references), `practice_set_questions` (6), `current_affairs_days` (7), `support_tickets` (1), `exam_subjects`
   (1).

   Two of these deserve separate treatment. `support_tickets` is a **naming mismatch**, not a missing feature —
   the schema defines `support_requests` (`init:317`), used correctly at five other call sites, and
   `app/live-forms/page.tsx:301` writes to the wrong name, which is why those submissions vanish. And
   `exam_subjects` is worse than merely absent: `20260828_create_exam_updates_and_neet.sql:146` and
   `20260828_seed_cuet_upsc_ssc.sql:99` both `INSERT INTO public.exam_subjects`, and
   `20260826_admin_rls_security.sql:59,154` creates a policy on it. **Three migrations therefore fail outright
   against a fresh database.** The table exists in production only because it was created out of band.
2. **Ordering.** Files share the `20260826` prefix, and `20260826_create_live_forms.sql` calls
   `public.is_admin()`, which is created in `20260826_admin_rls_security.sql`. Lexical ordering does not
   guarantee the function exists first.

### The fix

1. `supabase db dump --schema public` from production. Diff against the migrations.
2. Write a `20260829_backfill_undocumented_schema.sql` that creates the five missing tables with `IF NOT
   EXISTS`, plus their indexes and policies, so it is a no-op against production and correct against empty.
3. Renumber so dependencies precede dependents: `is_admin()` before anything that references it.
4. Add a CI job that applies the full migration set to an empty Postgres and fails on error. This is the check
   that keeps the problem from recurring.
5. Stand up a staging Supabase project from the migrations and point a staging web deployment at it.

**Do not attempt §0.1–0.3 without staging.** Tightening RLS against production with no rehearsal risks locking
out real students mid-attempt.

---

## 0.7 — P1: server-side attempt lifecycle, scoring, and streaks

### Why this belongs in Phase 0

The mobile timer must be anchored to a server deadline (a JS interval on a phone is not a clock), and a score
computed on a device the user controls cannot be trusted. Both requirements point at the same small set of
functions. They also fix three live web defects: the pause-by-backgrounding exploit, the fabricated percentile,
and the streak that never resets.

### Schema additions

```sql
ALTER TABLE public.test_attempts
  ADD COLUMN IF NOT EXISTS deadline_at    TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS server_scored  BOOLEAN NOT NULL DEFAULT FALSE;

-- profiles has streak_count and last_active_date but no longest-streak column
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS longest_streak INT NOT NULL DEFAULT 0;
```

### Function contracts

All five are `SECURITY DEFINER` **with `SET search_path = public, pg_temp`** — the existing `is_admin()` omits
this, which is a known Postgres hardening gap and should be fixed in the same migration.

```
start_test_attempt(p_test_id uuid)
  → { attempt_id, deadline_at, total_questions, sections }
  · asserts auth.uid() is not null
  · reuses an existing in_progress attempt for the same test rather than creating a duplicate
  · deadline_at := now() + (mock_tests.duration_minutes || ' minutes')::interval

get_attempt_questions(p_attempt_id uuid)
  → question rows WITHOUT correct_option or explanation
  · asserts the attempt belongs to auth.uid() and status = 'in_progress'

submit_test_attempt(p_attempt_id uuid, p_answers jsonb)
  → the scorecard
  · IDEMPOTENT: if status <> 'in_progress', return the stored result unchanged
  · grades against question_options / questions server-side, applying the test's marking scheme
  · rejects answers submitted after deadline_at + 60s grace, marking status = 'timed_out'
    and grading whatever was received (never a score of 0 — see §0.12)
  · writes test_answers, then test_attempts (score, accuracy, section_scores, summary,
    submitted_at, status, server_scored = true)
  · refreshes user_performance_summary in the same transaction

touch_streak()
  → { streak_count, longest_streak, last_active_date }
  · day boundaries in Asia/Kolkata, not UTC
  · same day → no change; yesterday → increment; older → reset to 1

get_attempt_percentile(p_attempt_id uuid)
  → { percentile, rank, cohort_size }
  · computed from submitted test_attempts for the same test_id
  · returns nulls when cohort_size < 20, so the UI can honestly say "not enough data"
```

Idempotency on `submit_test_attempt` is not optional for mobile: a submit that times out and retries must not
double-write or return a different score.

Grant execute narrowly:

```sql
REVOKE ALL ON FUNCTION public.submit_test_attempt(uuid, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_test_attempt(uuid, jsonb) TO authenticated;
-- same for the others
```

### Hiding the answer key

`app/mock-tests/[testId]/attempt/page.tsx` fetches
`select('*, question:questions(*, options:question_options(*), subject:subjects(*)))`, which includes
`questions.correct_option` and `questions.explanation`. The answer key is in the payload before the student
answers anything.

Fix in two steps, so nothing breaks abruptly:

1. Add a `public.questions_public` view (or a `get_attempt_questions` RPC) exposing everything except
   `correct_option` and `explanation`. Point the attempt runner at it. Solutions review continues to read the
   full row *after* submission.
2. Once no client reads the key pre-submission, tighten the `questions` SELECT policy — currently
   `USING (true)` for everyone — so the sensitive columns are reachable only via the view and by admins.

**[UNVERIFIED — the exact marking-scheme columns on `mock_tests` (negative marking, per-section marks) need
confirming against the live table before `submit_test_attempt` can be written precisely.]**

### `user_performance_summary`

The table exists, is well-designed, and is **never written to**. Meanwhile the dashboard fetches ten attempts
plus roughly a thousand answer rows and aggregates them in JavaScript on every visit. Populating it inside
`submit_test_attempt` turns that into a single-row read for both platforms — the largest available performance
win in the product, for both web and mobile.

---

## 0.8 — P1: PYQ PDFs and private storage

### The defect

`pyq_papers` has `pdf_storage_path` and `storage_bucket`. The UI reads `paper.pdf_url`, which does not exist,
so `undefined` falls through to a hardcoded W3C `dummy.pdf`. **Every PYQ PDF in the product is a blank
placeholder.** `lib/types.ts` describes the nonexistent column, which is how this survived.

Separately, all three buckets are `public = true`, so even a correct URL would be universally readable — no
content can ever be gated, now or when anything paid is introduced.

### The fix

1. Correct `lib/types.ts` to match the table.
2. Read path becomes `supabase.storage.from(paper.storage_bucket).createSignedUrl(paper.pdf_storage_path, 3600)`.
3. Make `documents` private:

```sql
UPDATE storage.buckets SET public = false WHERE id = 'documents';

CREATE POLICY "documents_read_authenticated" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'documents');
```

`question-assets` and `public-assets` stay public — question images and logos benefit from CDN caching and
carry no access requirement.

4. Add the missing `public-assets` write policy. `20260826_admin_rls_security.sql` adds storage policies for
   `documents` and `question-assets` only, so **uploads to `public-assets` currently fail**:

```sql
CREATE POLICY "Admin insert public-assets" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'public-assets' AND public.is_admin(auth.uid()));

CREATE POLICY "Admin update public-assets" ON storage.objects
  FOR UPDATE TO authenticated
  USING      (bucket_id = 'public-assets' AND public.is_admin(auth.uid()))
  WITH CHECK (bucket_id = 'public-assets' AND public.is_admin(auth.uid()));

CREATE POLICY "Admin delete public-assets" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'public-assets' AND public.is_admin(auth.uid()));
```

5. Remove every `dummy.pdf` and Rickroll fallback. Show a real empty state and log the error.

Signed URLs are also the prerequisite for the mobile download cache: fetch once, store under a stable key in
`expo-file-system`, never re-sign.

---

## 0.9 — P1: content pipeline writes a column that does not exist

`app/admin/current-affairs/page.tsx` (lines 538–545) builds an options payload containing `is_correct` and
inserts it into `public.question_options`. That table has only `id, question_id, option_key, option_text,
option_image, created_at` (`20260826_init_taiyaribook.sql:115-123`) — `is_correct` exists on **`test_answers`**,
not here.

The insert therefore fails. Because the parent `questions` rows are committed first, the failure leaves
**orphaned questions with no options** in the database — silent, cumulative data corruption in the content
pipeline.

Fix: `question_options` identifies an option by `option_key` and the answer lives on the parent's
`questions.correct_option`, so the importer must write `option_key` / `option_text` only and set
`correct_option` on the question. Wrap the whole import in a single transaction (an RPC taking a `jsonb` array)
so a partial failure rolls back.

Worth fixing in the same pass: `question_options.option_key` is `CHAR(1) CHECK (option_key IN ('A','B','C','D'))`,
but the attempt page types the selected option as `'A'|'B'|'C'|'D'|'E'`. Either the constraint or the type is
wrong; five-option questions cannot currently be stored.

Then clean up existing orphans:

```sql
SELECT q.id, q.question_text
FROM public.questions q
LEFT JOIN public.question_options o ON o.question_id = q.id
WHERE o.id IS NULL;
```

**[UNVERIFIED — the orphan count is a live-database question.]**

---

## 0.10 — P1: timeout auto-submit records a score of zero

In `app/mock-tests/[testId]/attempt/page.tsx`, the countdown `useEffect` (lines 171-188) has dependency array
`[loading, test]`.

The visible countdown is fine — line 175 uses the functional updater `setRemainingSeconds(prev => ...)`. The
bug is in the expiry path: line 178 calls `handleAutoSubmit()` captured from the render in which the effect ran,
which reaches `handleFinalSubmit` (line 344) reading `answers` and `remainingSeconds` from that same stale
scope. On natural timeout it therefore grades an effectively empty answer map and writes **score 0** to
`test_attempts`.

This is live data corruption affecting real attempts, and it is the reason a student who runs out of time sees
a zero.

The correct fix is not a dependency-array patch — it is §0.7. Once the server grades from persisted
`test_answers` and enforces `deadline_at`, timeout submission grades whatever the student actually recorded and
the failure mode disappears. Until then, hold the answers in a ref so the timer callback reads current state.

Also worth an audit pass: existing `status = 'timed_out'` attempts with `score = 0` are likely victims rather
than genuine zeroes, and students may reasonably ask about them.

---

## 0.11 — P2: `bookmarks` cannot store a Live Form

```sql
content_type TEXT NOT NULL CHECK (content_type IN ('question','pyq_paper','current_affairs','study_material'))
```

Live Forms are absent, which is why bookmarking a form silently fails. Since form-deadline reminders are the
highest-value mobile-only feature and they are triggered by bookmarking, this constraint blocks a headline
feature.

```sql
ALTER TABLE public.bookmarks DROP CONSTRAINT IF EXISTS bookmarks_content_type_check;
ALTER TABLE public.bookmarks ADD CONSTRAINT bookmarks_content_type_check
  CHECK (content_type IN ('question','pyq_paper','current_affairs','study_material','live_form'));
```

Also fix the delete calls, which omit `.eq('content_type', ...)` and can therefore remove the wrong bookmark
when two content types share a UUID.

---

## 0.12 — P2: dates and the IST boundary

Two related bugs, both from treating dates as UTC:

- `app/admin/live-forms/page.tsx:184-185` does `new Date(formStartDate).toISOString()` where `formStartDate`
  comes from an `<input type="date">` (lines 507, 517) and is populated via `.split('T')[0]` at lines 146-147.
  A bare `YYYY-MM-DD` string parses as **UTC midnight**, so for an IST editor the stored date can land a day
  early. This is on the admin *write* path, which is why every form's dates can be off by one at the source.
  (`lib/utils/deadlineHelper.ts` itself is fine — all 17 of its call sites pass `TIMESTAMPTZ` columns.)
- `AuthContext.incrementStreak()` compares `toISOString()` dates. Between 00:00 and 05:29 IST the UTC date is
  still yesterday, so the streak logic misfires; combined with the read-modify-write pattern it means the
  streak never resets correctly.

Standardise on `Asia/Kolkata` everywhere: `touch_streak()` in Postgres for the streak, and explicit timezone
handling in the shared date helpers. The audience is entirely in one timezone, so this is a small, complete
fix rather than a general internationalisation problem.

---

## Suggested migration files

```
supabase/migrations/
  20260829_000_fix_migration_ordering.sql          -- §0.6 renumbering / dependency order
  20260829_010_backfill_undocumented_schema.sql    -- §0.6 five missing tables
  20260829_020_harden_profiles_rls.sql             -- §0.1
  20260829_030_harden_attempt_rls.sql              -- §0.2
  20260829_040_harden_support_rls.sql              -- §0.3
  20260829_050_attempt_lifecycle_rpcs.sql          -- §0.7
  20260829_060_performance_summary_refresh.sql     -- §0.7
  20260829_070_private_documents_bucket.sql        -- §0.8
  20260829_080_storage_public_assets_policies.sql  -- §0.8
  20260829_090_bookmarks_live_form.sql             -- §0.11
  20260829_100_search_path_hardening.sql           -- is_admin() search_path
```

Deployment order: staging first, full web regression (sign-up, sign-in, take a test, submit, view dashboard,
bookmark, admin CRUD), then production during a low-traffic window with a rollback migration ready for each
file.

---

## Verification checklist

Run as a non-admin authenticated user against staging. Every one of these must **fail**:

```
PATCH  /rest/v1/profiles?id=eq.<self>            { "role": "admin" }
GET    /rest/v1/test_attempts                     (returns rows for other users)
PATCH  /rest/v1/test_attempts?id=eq.<other>      { "score": 200 }
DELETE /rest/v1/test_answers?attempt_id=eq.<other>
GET    /rest/v1/support_requests                  (returns other users' rows)
GET    /rest/v1/questions?select=correct_option   (pre-submission)
POST   /rest/v1/rpc/submit_test_attempt           (with a forged score)
GET    <public documents bucket URL>              (unsigned)
```

And with no auth header at all:

```
GET /rest/v1/test_attempts
GET /rest/v1/bookmarks
GET /rest/v1/user_performance_summary
GET /rest/v1/support_requests
```

All must return empty or 401 — not data. That last block is the `OR auth.uid() IS NULL` regression test, and
it is worth putting in CI.
