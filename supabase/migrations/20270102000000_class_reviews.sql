-- Review lessons and exams on the weekly calendar. They cover a range of
-- lessons, so they do not fit class_sessions (one lesson, session 1 or 2).
-- Additive only: no existing table, column, row or policy changes.

create table public.class_reviews (
  id           uuid primary key default gen_random_uuid(),
  class_id     uuid not null references public.classes (id) on delete restrict,
  kind         text not null check (kind in ('review', 'exam')),
  first_lesson smallint not null references public.lessons (number),
  last_lesson  smallint not null references public.lessons (number),
  teach_date   date not null,                     -- the day of class, no hours
  created_at   timestamptz not null default now(),
  check (first_lesson <= last_lesson),
  unique (class_id, kind, last_lesson)            -- one review and one exam at most after a lesson
);
create index class_reviews_date on public.class_reviews (teach_date);
alter table public.class_reviews enable row level security;
revoke all on public.class_reviews from anon, authenticated;
grant select, insert, update, delete on public.class_reviews to authenticated, service_role;

create policy "teacher own classes" on public.class_reviews for all to authenticated
  using (public.teaches_class(class_id)) with check (public.teaches_class(class_id));
create policy "student enrolled class" on public.class_reviews for select to authenticated
  using (public.is_enrolled(class_id));
create policy "removed device" on public.class_reviews as restrictive for all to authenticated
  using (not public.is_device_removed()) with check (not public.is_device_removed());
