-- Applied to the live database on 2026-12-22; kept here so the repository matches it.
-- Any signed-in user could read every file in the documents bucket, drafts included.
-- Students get files through links the server signs.
drop policy if exists "Admin read documents" on storage.objects;
create policy "Admin read documents" on storage.objects
  for select to authenticated
  using (bucket_id = 'documents' and public.is_admin(public.current_user_profile_id()));

drop policy if exists "documents_read_authenticated" on storage.objects;
