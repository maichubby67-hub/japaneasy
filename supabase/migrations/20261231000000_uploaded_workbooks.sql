-- Homework the teacher uploads as md, json or zip: one row per lesson part, on
-- top of the lessons that ship with the site. Additive only. Giving a part as
-- homework copies it into exercises / questions as before, so replacing or
-- deleting a row here never changes homework already given.
create table public.workbook_parts (
  lesson     smallint not null references public.lessons (number),
  part_id    text not null check (part_id ~ '^[A-Za-z0-9_-]{1,40}$'), -- "rb"; also in exercises.source_ref
  position   smallint not null default 0,
  content    jsonb not null,                      -- WorkbookPart (Zod-validated), answers included
  file_name  text not null,
  updated_at timestamptz not null default now(),
  primary key (lesson, part_id)
);
alter table public.workbook_parts enable row level security;
create policy "admin all" on public.workbook_parts for all
  using (public.is_admin()) with check (public.is_admin());
-- The practice pages (/de-thi) need no login and already ship every answer key
-- to the browser (owner's decision), so uploaded lessons are readable too.
create policy "practice read" on public.workbook_parts for select to anon, authenticated using (true);
grant select, insert, update, delete on public.workbook_parts to authenticated, service_role;
grant select on public.workbook_parts to anon;

-- Pictures of uploaded homework. Public to read by address; only the admin adds or lists them.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('workbook-images', 'workbook-images', true, 10485760,
        array['image/png', 'image/jpeg', 'image/webp', 'image/gif']);
create policy "admin workbook images" on storage.objects for all
  using (bucket_id = 'workbook-images' and public.is_admin())
  with check (bucket_id = 'workbook-images' and public.is_admin());
