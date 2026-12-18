-- Unsubmitted homework answers, saved as the student works, so a draft
-- survives sign-out, reloads and switching browsers or devices (e.g. from the
-- Messenger in-app browser to Chrome). Drafts hold only the student's own
-- answers, never correct answers. The server deletes a draft on submit.
create table public.attempt_drafts (
  assignment_id uuid not null references public.assignments (id) on delete cascade,
  student_id    uuid not null references public.profiles (id) on delete cascade,
  answers       jsonb not null default '{}',   -- { [questionId]: number | string | null }
  updated_at    timestamptz not null default now(),
  primary key (assignment_id, student_id)       -- one draft per student per assignment
);
alter table public.attempt_drafts enable row level security;

create policy "admin all" on public.attempt_drafts for all
  using (public.is_admin()) with check (public.is_admin());
create policy "student own drafts" on public.attempt_drafts for all
  using (student_id = auth.uid())
  with check (student_id = auth.uid() and public.is_assigned_to_me(assignment_id));

grant select, insert, update, delete on public.attempt_drafts to authenticated, service_role;
