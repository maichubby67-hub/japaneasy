-- Lesson homework copied from the textbooks, moved out of the public site
-- files. Additive only: no existing table, column, row or policy changes.

-- Who may open lesson homework: the teacher's side and students in a class,
-- never a device the teacher removed.
create function public.can_read_workbooks() returns boolean
language sql stable security definer set search_path = '' as $$
  select not public.is_device_removed() and (public.is_staff() or exists (
    select 1 from public.class_enrollments where student_id = auth.uid() and left_at is null));
$$;
revoke execute on function public.can_read_workbooks() from public, anon;
grant execute on function public.can_read_workbooks() to authenticated, service_role;

create table public.workbooks (
  id         text primary key check (id ~ '^bai-[0-9]+$'), -- also in the page URL, e.g. "bai-26"
  lesson     smallint not null unique check (lesson between 1 and 50), -- Minna lesson
  outline    jsonb not null,  -- titles and question counts only, for lists (WorkbookOutlineSchema)
  content    jsonb not null,  -- the whole lesson with its answer key (WorkbookSchema)
  updated_at timestamptz not null default now()
);
alter table public.workbooks enable row level security;
revoke all on public.workbooks from anon;
grant select, insert, update, delete on public.workbooks to authenticated, service_role;

create policy "admin all"     on public.workbooks for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy "class members" on public.workbooks for select to authenticated
  using (public.can_read_workbooks());

-- Textbook pictures, opened with short-lived signed links.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('workbook-images', 'workbook-images', false, 5242880, array['image/png', 'image/jpeg', 'image/webp']);
create policy "admin workbook images" on storage.objects for all to authenticated
  using (bucket_id = 'workbook-images' and public.is_admin())
  with check (bucket_id = 'workbook-images' and public.is_admin());
create policy "class members workbook images" on storage.objects for select to authenticated
  using (bucket_id = 'workbook-images' and public.can_read_workbooks());
