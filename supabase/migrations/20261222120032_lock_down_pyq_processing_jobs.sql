-- Applied to the live database on 2026-12-22; kept here so the repository matches it.
-- "Allow service and admin manage" let anyone, signed in or not, read and change every PYQ import job.
drop policy if exists "Allow service and admin manage PYQ processing jobs" on public.pyq_processing_jobs;
-- The name an earlier migration in this repository used
drop policy if exists "Admins manage PYQ processing jobs" on public.pyq_processing_jobs;
drop policy if exists "Admin manage pyq_processing_jobs" on public.pyq_processing_jobs;

create policy "Admin manage pyq_processing_jobs" on public.pyq_processing_jobs
  for all to authenticated
  using (public.is_admin(public.current_user_profile_id()))
  with check (public.is_admin(public.current_user_profile_id()));

revoke all on public.pyq_processing_jobs from anon;
