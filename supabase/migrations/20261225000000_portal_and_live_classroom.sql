-- Teacher portal and live classroom: enrollments, teaching sessions on the
-- calendar, one exercise bank, one table for every student answer, and live
-- classroom state. Additive only: no table, column or row is removed.
-- Correct answers stay in tables students cannot read; the server grades and
-- writes results with the service role.

do $$
begin
  if to_regclass('public.attempt_drafts') is null then
    raise exception 'Run 20261216000000_attempt_drafts.sql first, then run this file again. Nothing was changed.';
  end if;
end $$;

-- Enums ------------------------------------------------------------------
-- New enum values cannot be used as enum literals until this migration
-- commits, so the statements below compare them as text.
alter type public.user_role       add value if not exists 'teacher';
alter type public.question_kind   add value if not exists 'blanks';   -- one or more answer boxes
alter type public.question_kind   add value if not exists 'table';    -- conjugation table row
alter type public.question_kind   add value if not exists 'order';    -- put words in order
alter type public.question_kind   add value if not exists 'match';    -- furigana / vocabulary pairs
alter type public.question_source add value if not exists 'workbook'; -- src/data/workbooks

create type public.class_session_status as enum ('planned', 'taught', 'cancelled');
create type public.live_session_status  as enum ('waiting', 'active', 'paused', 'completed', 'closed');
create type public.live_question_state  as enum ('pending', 'open', 'closed', 'revealed');
create type public.material_kind        as enum ('slide', 'document', 'link');

-- Lessons (Minna no Nihongo 1-50) ----------------------------------------
create table public.lessons (
  number smallint primary key check (number between 1 and 50),
  level  public.jlpt_level not null,
  title  text not null,
  constraint lesson_level check ((number <= 25) = (level = 'N5'))
);
alter table public.lessons enable row level security;
insert into public.lessons (number, level, title)
select n, (case when n <= 25 then 'N5' else 'N4' end)::public.jlpt_level, 'Bài ' || n
from generate_series(1, 50) as n;

-- Classes and enrollments ------------------------------------------------
alter table public.classes
  add column teacher_id uuid default auth.uid() references public.profiles (id) on delete set null;
-- Students open the class link (/lop/<join_code>) and pick their name; no email.
-- The teacher can change the code to retire an old link.
alter table public.classes
  add column join_code text not null unique
    default substr(replace(gen_random_uuid()::text, '-', ''), 1, 12)
    check (join_code ~ '^[a-z0-9]{8,32}$');
-- Existing classes belong to the current teacher account.
update public.classes
set teacher_id = (select id from public.profiles where role = 'admin' order by created_at limit 1)
where teacher_id is null;

-- A student can be in several classes; leaving keeps the row as history.
create table public.class_enrollments (
  class_id   uuid not null references public.classes (id) on delete restrict,
  student_id uuid not null references public.profiles (id) on delete cascade,
  joined_at  timestamptz not null default now(),
  left_at    timestamptz,                         -- null = currently enrolled
  locked_at  timestamptz,                         -- set = no new device may pick this name
  primary key (class_id, student_id)
);
alter table public.class_enrollments enable row level security;
create index class_enrollments_student on public.class_enrollments (student_id);

insert into public.class_enrollments (class_id, student_id, joined_at)
select class_id, id, created_at from public.profiles
where class_id is not null and role = 'student';

-- Devices that entered by picking a name. The teacher sees them and can remove
-- one (wrong name picked); a removed device loses access at once.
create table public.student_devices (
  id              uuid primary key default gen_random_uuid(),
  student_id      uuid not null references public.profiles (id) on delete cascade,
  class_id        uuid not null references public.classes (id) on delete restrict,
  auth_session_id uuid not null unique,           -- session_id claim of the login
  label           text not null default '',       -- "Chrome, Windows"
  signed_in_at    timestamptz not null default now(),
  last_seen_at    timestamptz not null default now(),
  revoked_at      timestamptz                     -- set = removed by the teacher
);
alter table public.student_devices enable row level security;
create index student_devices_student on public.student_devices (student_id);

-- The class roster belongs to the teacher, so students no longer rename themselves.
create or replace function public.guard_profile_update() returns trigger
language plpgsql set search_path = '' as $$
begin
  -- auth.uid() is null for the SQL editor and the service role (trusted).
  if auth.uid() is not null and not public.is_admin() and (new.role is distinct from old.role
      or new.class_id is distinct from old.class_id
      or new.full_name is distinct from old.full_name
      or new.email is distinct from old.email) then
    raise exception 'only the teacher can change name, role, class or email';
  end if;
  return new;
end $$;

-- The current "Lớp & học viên" screen still edits profiles.class_id, so keep
-- enrollments in step with it until that screen writes enrollments directly.
create function public.sync_enrollment_from_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and old.class_id is not null and old.class_id is distinct from new.class_id then
    update public.class_enrollments set left_at = now()
    where class_id = old.class_id and student_id = new.id and left_at is null;
  end if;
  if new.class_id is not null and new.role::text = 'student' then
    insert into public.class_enrollments (class_id, student_id) values (new.class_id, new.id)
    on conflict (class_id, student_id) do update set left_at = null;
  end if;
  return new;
end $$;
create trigger sync_enrollment after insert or update of class_id on public.profiles
  for each row execute function public.sync_enrollment_from_profile();

-- Teaching sessions (weekly calendar) ------------------------------------
create table public.class_sessions (
  id         uuid primary key default gen_random_uuid(),
  class_id   uuid not null references public.classes (id) on delete restrict,
  lesson     smallint not null references public.lessons (number),
  session_no smallint not null check (session_no in (1, 2)),
  teach_date date not null,                       -- the day of class, no hours
  content    text not null default '',            -- "Ngữ pháp và Kanji"
  status     public.class_session_status not null default 'planned',
  created_at timestamptz not null default now(),
  unique (class_id, lesson, session_no)
);
alter table public.class_sessions enable row level security;
create index class_sessions_date on public.class_sessions (teach_date);

create table public.session_materials (
  id               uuid primary key default gen_random_uuid(),
  class_session_id uuid not null references public.class_sessions (id) on delete cascade,
  kind             public.material_kind not null,
  title            text not null,
  url              text not null check (url ~ '^https://'),
  position         smallint not null default 0
);
alter table public.session_materials enable row level security;
create index session_materials_session on public.session_materials (class_session_id);

-- Exercise bank: exercises group the rows of the existing questions table --
create table public.exercises (
  id            uuid primary key default gen_random_uuid(),
  lesson        smallint not null references public.lessons (number),
  session_no    smallint not null check (session_no in (1, 2)),
  part          text not null,                    -- "Renshuu B"
  title         text not null,
  instruction   text,
  grammar_point text,                             -- groups results for "needs revision"
  layout        jsonb not null default '{}',      -- examples, word box, table columns, images
  audio_url     text,
  source_ref    text unique,                      -- "bai-26/rb/26-RB1"
  position      smallint not null default 0,
  created_at    timestamptz not null default now()
);
alter table public.exercises enable row level security;
create index exercises_lesson on public.exercises (lesson, session_no);

alter table public.questions
  add column exercise_id    uuid references public.exercises (id) on delete restrict,
  add column position       smallint not null default 0,
  add column content        jsonb,                -- WorkbookItem, answers included
  add column max_score      smallint not null default 1 check (max_score > 0), -- one point per box
  add column explanation_vi text;
create index questions_exercise on public.questions (exercise_id, position);

alter table public.questions drop constraint question_shape;
alter table public.questions add constraint question_shape check (
  (kind::text = 'choice' and cardinality(choices) >= 2
     and correct_index >= 0 and correct_index < cardinality(choices)
     and accepted_answers is null)
  or
  (kind::text = 'fill' and cardinality(accepted_answers) >= 1
     and choices is null and correct_index is null)
  or
  (kind::text in ('blanks', 'table', 'order', 'match') and content is not null
     and choices is null and correct_index is null and accepted_answers is null)
);

-- Homework: link to the teaching session it belongs to -------------------
-- Assigned date = published_at, deadline = due_at, teaching date = class_sessions.teach_date.
alter table public.assignments
  add column class_session_id uuid references public.class_sessions (id) on delete restrict;
create index assignments_session on public.assignments (class_session_id);
create index assignments_due on public.assignments (due_at);

-- attempts stays the per-assignment total; single answers go to student_answers.
alter table public.attempts
  add column completed_at   timestamptz,          -- every assigned question answered
  add column active_seconds integer not null default 0 check (active_seconds >= 0),
  alter column answers set default '{}',
  alter column results set default '[]';
-- Until now an attempt was always one complete submission.
update public.attempts set completed_at = submitted_at where completed_at is null;

-- Reminders appear inside the app when the student next enters (no email needed).
create table public.assignment_reminders (
  assignment_id uuid not null references public.assignments (id) on delete cascade,
  student_id    uuid not null references public.profiles (id) on delete cascade,
  sent_on       date not null default (now() at time zone 'Asia/Ho_Chi_Minh')::date,
  sent_at       timestamptz not null default now(),
  primary key (assignment_id, student_id, sent_on) -- at most one reminder a day
);
alter table public.assignment_reminders enable row level security;

-- Live classroom ---------------------------------------------------------
create table public.live_sessions (
  id                  uuid primary key default gen_random_uuid(),
  class_id            uuid not null references public.classes (id) on delete restrict,
  class_session_id    uuid references public.class_sessions (id) on delete restrict,
  teacher_id          uuid not null references public.profiles (id) on delete restrict,
  code                text not null check (code ~ '^[A-Z0-9]{6}$'),
  status              public.live_session_status not null default 'waiting',
  current_question_id uuid,                       -- FK added below
  version             integer not null default 0, -- grows on every change; clients detect gaps
  created_at          timestamptz not null default now(),
  started_at          timestamptz,
  ended_at            timestamptz
);
alter table public.live_sessions enable row level security;
create unique index live_sessions_open_code on public.live_sessions (code)
  where status in ('waiting', 'active', 'paused');
create unique index live_sessions_one_open_per_class on public.live_sessions (class_id)
  where status in ('waiting', 'active', 'paused');

create table public.live_participants (
  live_session_id uuid not null references public.live_sessions (id) on delete restrict,
  student_id      uuid not null references public.profiles (id) on delete cascade,
  joined_at       timestamptz not null default now(),
  last_seen_at    timestamptz not null default now(),
  primary key (live_session_id, student_id)
);
alter table public.live_participants enable row level security;

create table public.live_questions (
  id              uuid primary key default gen_random_uuid(),
  live_session_id uuid not null references public.live_sessions (id) on delete restrict,
  question_id     uuid not null references public.questions (id) on delete restrict,
  position        smallint not null,
  snapshot        jsonb not null,                 -- question as asked, answers included
  state           public.live_question_state not null default 'pending',
  allow_resubmit  boolean not null default false,
  opened_at       timestamptz,
  closed_at       timestamptz,
  revealed_at     timestamptz,
  unique (live_session_id, position),
  unique (id, question_id),
  unique (id, live_session_id)
);
alter table public.live_questions enable row level security;
-- The current question must belong to the same live session.
alter table public.live_sessions
  add foreign key (current_question_id, id) references public.live_questions (id, live_session_id);

-- Every answer, from homework and from the live classroom ----------------
create table public.student_answers (
  id               uuid primary key,              -- made by the client; a retry reuses it
  student_id       uuid not null references public.profiles (id) on delete cascade,
  question_id      uuid not null references public.questions (id) on delete restrict,
  assignment_id    uuid references public.assignments (id) on delete restrict,
  live_question_id uuid,
  attempt_no       smallint not null default 1 check (attempt_no > 0),
  answer           jsonb not null,
  score            smallint not null check (score >= 0),
  max_score        smallint not null check (max_score > 0),
  override_score   smallint,                      -- teacher's manual grade, if any
  duration_ms      integer check (duration_ms >= 0),
  submitted_at     timestamptz not null default now(), -- server clock
  constraint answer_source check (num_nonnulls(assignment_id, live_question_id) = 1),
  constraint score_range check (score <= max_score and override_score between 0 and max_score),
  foreign key (live_question_id, question_id)
    references public.live_questions (id, question_id) on delete restrict
);
alter table public.student_answers enable row level security;
create unique index student_answers_homework
  on public.student_answers (assignment_id, student_id, question_id, attempt_no)
  where assignment_id is not null;
create unique index student_answers_live
  on public.student_answers (live_question_id, student_id, attempt_no)
  where live_question_id is not null;
create index student_answers_student on public.student_answers (student_id);
create index student_answers_question on public.student_answers (question_id);

-- Frozen results of a teaching session -----------------------------------
create table public.session_reports (
  class_session_id uuid primary key references public.class_sessions (id) on delete restrict,
  results          jsonb not null,
  frozen_at        timestamptz not null default now()
);
alter table public.session_reports enable row level security;

-- Access helpers (security definer avoids RLS recursion) -----------------
create function public.is_staff() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles
                 where id = auth.uid() and role::text in ('admin', 'teacher'));
$$;

create function public.is_device_removed() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.student_devices
                 where auth_session_id = nullif(auth.jwt() ->> 'session_id', '')::uuid
                   and revoked_at is not null);
$$;

-- Admin, or the teacher this class is assigned to.
create function public.teaches_class(p_class uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.is_admin() or (public.is_staff() and exists (
    select 1 from public.classes where id = p_class and teacher_id = auth.uid()));
$$;

create function public.is_enrolled(p_class uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.class_enrollments
                 where class_id = p_class and student_id = auth.uid() and left_at is null);
$$;

create function public.teaches_class_session(p_session uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.class_sessions s
                 where s.id = p_session and public.teaches_class(s.class_id));
$$;

create function public.teaches_assignment(p_assignment uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.assignments a
                 where a.id = p_assignment and public.teaches_class_session(a.class_session_id));
$$;

create function public.teaches_live_session(p_live uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.live_sessions l
                 where l.id = p_live and public.teaches_class(l.class_id));
$$;

create function public.teaches_live_question(p_question uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.live_questions q
                 where q.id = p_question and public.teaches_live_session(q.live_session_id));
$$;

create function public.teaches_student(p_student uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.class_enrollments e
                 where e.student_id = p_student and public.teaches_class(e.class_id));
$$;

create function public.is_live_question_revealed(p_question uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.live_questions
                 where id = p_question and state = 'revealed');
$$;

-- Homework for a class reaches everyone enrolled in it, not only students
-- whose profiles.class_id points there.
create or replace function public.is_assigned_to_me(p_assignment uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.assignment_targets t
    where t.assignment_id = p_assignment
      and (t.student_id = auth.uid() or public.is_enrolled(t.class_id)));
$$;

-- RLS: admin and class teacher -------------------------------------------
create policy "read lessons"    on public.lessons   for select to authenticated using (true);
create policy "admin all"       on public.lessons   for all using (public.is_admin()) with check (public.is_admin());
create policy "admin all"       on public.exercises for all using (public.is_admin()) with check (public.is_admin());
create policy "staff read bank" on public.exercises for select using (public.is_staff());
create policy "staff read bank" on public.questions for select using (public.is_staff());

create policy "teacher own classes" on public.classes for select using (public.teaches_class(id));
create policy "teacher own students" on public.profiles for select using (public.teaches_student(id));
create policy "teacher own classes" on public.class_enrollments for all
  using (public.teaches_class(class_id)) with check (public.teaches_class(class_id));
create policy "teacher own classes" on public.student_devices for select using (public.teaches_class(class_id));
create policy "teacher own classes" on public.class_sessions for all
  using (public.teaches_class(class_id)) with check (public.teaches_class(class_id));
create policy "teacher own classes" on public.session_materials for all
  using (public.teaches_class_session(class_session_id)) with check (public.teaches_class_session(class_session_id));

create policy "teacher own classes" on public.assignments for all
  using (public.teaches_class_session(class_session_id)) with check (public.teaches_class_session(class_session_id));
create policy "teacher own classes" on public.assignment_questions for all
  using (public.teaches_assignment(assignment_id)) with check (public.teaches_assignment(assignment_id));
create policy "teacher own classes" on public.assignment_targets for all
  using (public.teaches_assignment(assignment_id))
  with check (public.teaches_assignment(assignment_id)
    and (public.teaches_class(class_id) or public.teaches_student(student_id)));
create policy "teacher own classes" on public.attempts for select using (public.teaches_assignment(assignment_id));
create policy "teacher own classes" on public.assignment_reminders for select using (public.teaches_assignment(assignment_id));

-- Live state and answers change only through the server (service role).
create policy "teacher own classes" on public.live_sessions     for select using (public.teaches_class(class_id));
create policy "teacher own classes" on public.live_participants for select using (public.teaches_live_session(live_session_id));
create policy "teacher own classes" on public.live_questions    for select using (public.teaches_live_session(live_session_id));
create policy "teacher own classes" on public.student_answers   for select
  using (public.teaches_assignment(assignment_id) or public.teaches_live_question(live_question_id) or public.is_admin());

-- Reports can be added and read, never edited: history stays as it was.
create policy "teacher read"   on public.session_reports for select using (public.teaches_class_session(class_session_id));
create policy "teacher freeze" on public.session_reports for insert with check (public.teaches_class_session(class_session_id));

-- RLS: students ----------------------------------------------------------
create policy "student own enrollments" on public.class_enrollments for select using (student_id = auth.uid());
create policy "student own reminders"   on public.assignment_reminders for select using (student_id = auth.uid());
create policy "student enrolled class"  on public.classes           for select using (public.is_enrolled(id));
create policy "student enrolled class"  on public.class_sessions    for select using (public.is_enrolled(class_id));
create policy "student enrolled class"  on public.session_materials for select
  using (exists (select 1 from public.class_sessions s
                 where s.id = class_session_id and public.is_enrolled(s.class_id)));
create policy "student enrolled class"  on public.live_sessions     for select using (public.is_enrolled(class_id));
create policy "student own presence"    on public.live_participants for select using (student_id = auth.uid());
-- A live answer (with its score) becomes visible only once the teacher reveals it.
create policy "student own answers"     on public.student_answers   for select
  using (student_id = auth.uid()
    and (assignment_id is not null or public.is_live_question_revealed(live_question_id)));
-- No student policy on exercises, questions or live_questions: they hold answers.

-- A device the teacher removed reads and writes nothing, whatever else allows it.
do $$
declare t text;
begin
  foreach t in array array['profiles', 'classes', 'class_enrollments', 'class_sessions',
    'session_materials', 'assignments', 'assignment_reminders', 'attempts', 'attempt_drafts',
    'live_sessions', 'live_participants', 'student_answers'] loop
    execute format('create policy "removed device" on public.%I as restrictive for all
      using (not public.is_device_removed()) with check (not public.is_device_removed())', t);
  end loop;
end $$;

-- API access (RLS above still decides the rows) --------------------------
grant select, insert, update, delete on all tables in schema public to authenticated, service_role;
grant execute on all functions in schema public to authenticated, service_role;
