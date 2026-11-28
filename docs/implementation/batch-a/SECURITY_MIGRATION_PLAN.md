# Batch A — Security Migration Plan

All 5 migrations are narrowly scoped, transactional (`BEGIN; ... COMMIT;`), and paired with `*_rollback.sql` files stored outside `supabase/migrations/` in `supabase/recovery/batch-a/`.

| Order | Migration File | Issue IDs | Target Objects |
| :---: | :--- | :--- | :--- |
| 1 | `2026112901_drop_test_rpcs_and_revoke_anon_definer.sql` | `TB-SEC-P0-001` | 5 `*_for_test` functions, 6 internal/trigger functions, 8 student RPCs |
| 2 | `2026112902_harden_pyq_jobs_and_question_attempts_rls.sql` | `TB-SEC-P0-002`, `TB-SEC-P0-003` | `public.pyq_processing_jobs`, `public.question_attempts` |
| 3 | `2026112903_harden_storage_buckets_rls.sql` | `TB-SEC-P0-004` | `storage.objects` (`documents`, `CA`, `public-assets`, `question-assets`, `exam-guides`) |
| 4 | `2026112904_restrict_question_answer_confidentiality.sql` | `TB-SEC-P0-005` | `public.questions` column privileges |
| 5 | `2026112905_harden_views_and_function_search_paths.sql` | `TB-SEC-P1-001` | `public.v_admin_questions_status`, 9 `public` functions |

**Note on Out-of-Band Clerk Migration:** Live `pg_proc` confirms `current_user_profile_id()` and `is_admin(uuid)` are already deployed in production (`fgeynvegdligvuqwprks`), even though `20261001_clerk_student_rls.sql` was recorded under a different timestamp. Batch A migrations safely reference `public.current_user_profile_id()` and `public.is_admin(uuid)`.
