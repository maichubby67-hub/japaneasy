-- How far each student is with the flashcards of a lesson. Additive only: no
-- existing table, column, row or policy changes. The cards themselves are part
-- of the lesson (workbooks.content -> flashcards).

create table public.flashcard_progress (
  student_id uuid not null references public.profiles (id) on delete cascade,
  lesson     smallint not null check (lesson between 1 and 50), -- Minna lesson
  deck       text not null check (deck in ('vocab', 'kanji')),
  known      smallint not null default 0 check (known >= 0),    -- cards swiped right
  total      smallint not null check (total > 0),               -- cards in the deck when saved
  flips      integer not null default 0 check (flips >= 0),     -- times a card was turned to its meaning
  best_score smallint check (best_score between 0 and 100),     -- best full run of the exercise, null = not done
  cards      jsonb not null default '{}'                        -- per card: flips, again, known (CardStatsSchema)
             check (jsonb_typeof(cards) = 'object' and pg_column_size(cards) < 65536),
  updated_at timestamptz not null default now(),
  primary key (student_id, lesson, deck),
  check (known <= total)
);
create index flashcard_progress_lesson_idx on public.flashcard_progress (lesson);
alter table public.flashcard_progress enable row level security;
revoke all on public.flashcard_progress from anon, authenticated;
grant select, insert, update on public.flashcard_progress to authenticated;
grant select, insert, update, delete on public.flashcard_progress to service_role;

create policy "own read"   on public.flashcard_progress for select to authenticated
  using (student_id = auth.uid());
create policy "own insert" on public.flashcard_progress for insert to authenticated
  with check (student_id = auth.uid() and public.can_read_workbooks());
create policy "own update" on public.flashcard_progress for update to authenticated
  using (student_id = auth.uid())
  with check (student_id = auth.uid() and public.can_read_workbooks());
create policy "teacher own students" on public.flashcard_progress for select to authenticated
  using (public.teaches_student(student_id));
create policy "removed device" on public.flashcard_progress as restrictive for all to authenticated
  using (not public.is_device_removed());
