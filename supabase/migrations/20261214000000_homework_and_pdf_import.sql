-- Homework assignments and PDF question import.
-- Answers live only in questions / assignment_questions (admin + server); students
-- read assignments through RLS and receive answer-free questions from the server.

-- Enums ------------------------------------------------------------------
create type public.user_role         as enum ('admin', 'student');
create type public.jlpt_level        as enum ('N5', 'N4');
create type public.question_kind     as enum ('choice', 'fill');
create type public.skill             as enum ('grammar', 'kanji', 'vocab', 'reading', 'listening');
create type public.question_source   as enum ('seed', 'pdf', 'manual');
create type public.import_status     as enum ('uploaded', 'extracting', 'draft', 'published', 'failed');
create type public.extraction_method as enum ('text', 'ai');

-- Classes ----------------------------------------------------------------
create table public.classes (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,                       -- "N5 tối thứ 3"
  level      public.jlpt_level not null,
  created_at timestamptz not null default now()
);
alter table public.classes enable row level security;

-- Profiles (one row per auth user) ---------------------------------------
create table public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  full_name  text not null,
  email      text not null,
  role       public.user_role not null default 'student',
  class_id   uuid references public.classes (id) on delete set null,
  theme      text not null default 'sakura'
             check (theme in ('sakura', 'matcha', 'lemon', 'sora')),
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;

-- Helper: is the caller the teacher? (security definer avoids RLS recursion)
create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles
                 where id = auth.uid() and role = 'admin');
$$;

-- New sign-ups always become students; the teacher is promoted once by hand.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name, email)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''), new.email);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Questions bank (answers live here; students never read this table) -----
create table public.questions (
  id               uuid primary key default gen_random_uuid(),
  lesson           smallint not null check (lesson between 1 and 50),
  session          smallint not null check (session in (1, 2)),
  skill            public.skill not null,
  kind             public.question_kind not null,
  prompt           text not null,
  passage          text,                          -- reading text, if any
  choices          text[],                        -- kind = 'choice'
  correct_index    smallint,                      -- kind = 'choice'
  accepted_answers text[],                        -- kind = 'fill'
  source           public.question_source not null,
  source_ref       text unique,                   -- seed: id from src/data/lessons
  pdf_import_id    uuid,                          -- FK added below
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  constraint question_shape check (
    (kind = 'choice' and cardinality(choices) >= 2
       and correct_index >= 0 and correct_index < cardinality(choices)
       and accepted_answers is null)
    or
    (kind = 'fill' and cardinality(accepted_answers) >= 1
       and choices is null and correct_index is null)
  )
);
alter table public.questions enable row level security;

-- PDF imports (draft questions kept as JSON until the teacher publishes) --
create table public.pdf_imports (
  id           uuid primary key default gen_random_uuid(),
  storage_path text not null,                     -- object in bucket 'pdf-imports'
  file_name    text not null,
  lesson       smallint check (lesson between 1 and 50),
  status       public.import_status not null default 'uploaded',
  method       public.extraction_method,          -- set after extraction
  page_count   integer,
  drafts       jsonb not null default '[]',       -- DraftQuestion[] (Zod-validated)
  error        text,
  created_at   timestamptz not null default now(),
  published_at timestamptz
);
alter table public.pdf_imports enable row level security;
alter table public.questions
  add foreign key (pdf_import_id) references public.pdf_imports (id) on delete set null;

-- Assignments ------------------------------------------------------------
create table public.assignments (
  id           uuid primary key default gen_random_uuid(),
  title        text not null,
  lesson       smallint not null check (lesson between 1 and 50),
  due_at       timestamptz not null,
  published_at timestamptz,                       -- null = still a draft
  created_at   timestamptz not null default now()
);
alter table public.assignments enable row level security;

-- Frozen copy of each question at publish time (answers included) ---------
create table public.assignment_questions (
  assignment_id uuid not null references public.assignments (id) on delete cascade,
  position      smallint not null,
  question_id   uuid references public.questions (id) on delete set null,
  snapshot      jsonb not null,                   -- full Question incl. answers
  primary key (assignment_id, position)
);
alter table public.assignment_questions enable row level security;

-- Who receives an assignment: a whole class or one student ---------------
create table public.assignment_targets (
  id            uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.assignments (id) on delete cascade,
  class_id      uuid references public.classes (id) on delete cascade,
  student_id    uuid references public.profiles (id) on delete cascade,
  constraint one_target check (num_nonnulls(class_id, student_id) = 1),
  unique (assignment_id, class_id),
  unique (assignment_id, student_id)
);
alter table public.assignment_targets enable row level security;

create function public.is_assigned_to_me(p_assignment uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.assignment_targets t
    where t.assignment_id = p_assignment
      and (t.student_id = auth.uid()
           or t.class_id = (select class_id from public.profiles where id = auth.uid())));
$$;

-- Attempts (one submission per student per assignment) -------------------
create table public.attempts (
  id             uuid primary key default gen_random_uuid(),
  assignment_id  uuid not null references public.assignments (id) on delete cascade,
  student_id     uuid not null references public.profiles (id) on delete cascade,
  answers        jsonb not null,                  -- { [position]: number | string | null }
  results        jsonb not null,                  -- per-question right/wrong + correct answer
  score          smallint not null,
  max_score      smallint not null,
  override_score smallint,                        -- teacher's manual grade, if any
  submitted_at   timestamptz not null default now(),
  unique (assignment_id, student_id)
);
alter table public.attempts enable row level security;

-- RLS policies -----------------------------------------------------------
create policy "admin all"      on public.classes              for all using (public.is_admin()) with check (public.is_admin());
create policy "admin all"      on public.questions            for all using (public.is_admin()) with check (public.is_admin());
create policy "admin all"      on public.pdf_imports          for all using (public.is_admin()) with check (public.is_admin());
create policy "admin all"      on public.assignments          for all using (public.is_admin()) with check (public.is_admin());
create policy "admin all"      on public.assignment_questions for all using (public.is_admin()) with check (public.is_admin());
create policy "admin all"      on public.assignment_targets   for all using (public.is_admin()) with check (public.is_admin());
create policy "admin all"      on public.attempts             for all using (public.is_admin()) with check (public.is_admin());
create policy "admin all"      on public.profiles             for all using (public.is_admin()) with check (public.is_admin());

create policy "student own class"  on public.classes  for select
  using (id = (select class_id from public.profiles where id = auth.uid()));
create policy "student own profile" on public.profiles for select using (id = auth.uid());
create policy "student edit own profile" on public.profiles for update
  using (id = auth.uid()) with check (id = auth.uid());
-- Students may change only their name and theme; role, class and email stay
-- teacher-controlled. (A trigger, not column grants: the teacher uses the same
-- database role and must still be able to move students between classes.)
create function public.guard_profile_update() returns trigger
language plpgsql set search_path = '' as $$
begin
  -- auth.uid() is null for the SQL editor and the service role (trusted).
  if auth.uid() is not null and not public.is_admin() and (new.role is distinct from old.role
      or new.class_id is distinct from old.class_id
      or new.email is distinct from old.email) then
    raise exception 'only the teacher can change role, class or email';
  end if;
  return new;
end $$;
create trigger guard_profile_update before update on public.profiles
  for each row execute function public.guard_profile_update();

create policy "student assigned"   on public.assignments for select
  using (published_at is not null and public.is_assigned_to_me(id));
create policy "student own attempts" on public.attempts for select
  using (student_id = auth.uid());
-- No student insert/update policy on attempts: the server grades, then writes
-- the row with the service_role key. assignment_questions stays admin-only, so
-- answers never reach the browser before submit.

-- Storage: private bucket for uploaded PDFs ------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('pdf-imports', 'pdf-imports', false, 52428800, array['application/pdf']);
create policy "admin pdf" on storage.objects for all
  using (bucket_id = 'pdf-imports' and public.is_admin())
  with check (bucket_id = 'pdf-imports' and public.is_admin());
