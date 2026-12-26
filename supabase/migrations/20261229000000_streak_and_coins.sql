-- Streak, coins and class leaderboard. Additive only: no existing table, column
-- or row changes. Rows are written by the server (service role) after it applies
-- the rules in src/domain/rewards.ts; browsers can only read.

-- One row per student and day on which the app was opened, or which a restreak saved.
create table public.study_days (
  student_id  uuid not null references public.profiles (id) on delete cascade,
  day         date not null,               -- calendar day in Vietnam
  restored_on date,                        -- null = app opened; set = day a restreak was used
  created_at  timestamptz not null default now(),
  primary key (student_id, day),           -- a day counts once, whatever the number of devices
  constraint restored_after_the_day check (restored_on > day)
);
alter table public.study_days enable row level security;

-- Current streak, kept so that the leaderboard does not recount every day.
create table public.student_streaks (
  student_id uuid primary key references public.profiles (id) on delete cascade,
  days       integer not null check (days > 0), -- opened days; restored days do not add
  started_on date not null,                     -- first day of this streak
  last_day   date not null,                     -- latest opened day
  constraint streak_dates check (started_on <= last_day)
);
alter table public.student_streaks enable row level security;

create type public.coin_reason as enum ('submission', 'milestone');

-- The coin ledger: one line per reward, never edited, so a later rule change
-- leaves earned coins as they were. Balance = sum(amount).
create table public.coin_entries (
  id          uuid primary key default gen_random_uuid(),
  student_id  uuid not null references public.profiles (id) on delete cascade,
  class_id    uuid references public.classes (id) on delete restrict, -- leaderboard it counts in
  reason      public.coin_reason not null,
  source_key  text not null,                    -- what was rewarded, e.g. "exercise:<id>", "milestone:14:2026-12-13"
  base_amount smallint not null check (base_amount >= 0),       -- before the multiplier; ranks the class
  multiplier  smallint not null default 1 check (multiplier > 0),
  bonus       smallint not null default 0 check (bonus >= 0),
  amount      integer generated always as (base_amount * multiplier + bonus) stored,
  earned_on   date not null,                    -- calendar day in Vietnam
  created_at  timestamptz not null default now(),
  unique (student_id, source_key),              -- redoing an exercise pays nothing
  constraint reason_shape check (
    (reason = 'submission' and class_id is not null and base_amount > 0 and bonus = 0)
    or (reason = 'milestone' and base_amount = 0 and bonus > 0))
);
alter table public.coin_entries enable row level security;
create index coin_entries_leaderboard on public.coin_entries (class_id, earned_on);

-- RLS: read only. No insert, update or delete policy on purpose.
create policy "student own days"       on public.study_days      for select using (student_id = auth.uid());
create policy "student own streak"     on public.student_streaks for select using (student_id = auth.uid());
create policy "student own coins"      on public.coin_entries    for select using (student_id = auth.uid());
create policy "teacher own students"   on public.study_days      for select using (public.teaches_student(student_id));
create policy "teacher own students"   on public.student_streaks for select using (public.teaches_student(student_id));
create policy "teacher own students"   on public.coin_entries    for select using (public.teaches_student(student_id));
create policy "removed device" on public.study_days      as restrictive for all using (not public.is_device_removed());
create policy "removed device" on public.student_streaks as restrictive for all using (not public.is_device_removed());
create policy "removed device" on public.coin_entries    as restrictive for all using (not public.is_device_removed());

grant select on public.study_days, public.student_streaks, public.coin_entries to authenticated;
revoke insert, update, delete, truncate on public.study_days, public.student_streaks, public.coin_entries from authenticated;
grant select, insert, update, delete on public.study_days, public.student_streaks, public.coin_entries to service_role;

-- The only way a student sees classmates: name, avatar, streak and coins, nothing else.
-- Weeks start on Monday. Ties share a rank.
create function public.class_leaderboard(p_class uuid, p_period text)
returns table (student_id uuid, full_name text, avatar text, streak_days integer, coins bigint, rank bigint)
language plpgsql stable security definer set search_path = '' as $$
declare
  v_today date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  v_from  date;
begin
  if p_period is null or p_period not in ('week', 'month') then
    raise exception 'period must be week or month';
  end if;
  if public.is_device_removed() or not (public.is_enrolled(p_class) or public.teaches_class(p_class)) then
    raise exception 'not a member of this class' using errcode = '42501';
  end if;
  v_from := date_trunc(p_period, v_today::timestamp)::date;
  return query
    select p.id, p.full_name, p.avatar,
      -- A streak not continued since yesterday reads 0 until the student returns.
      coalesce((select s.days from public.student_streaks s
                where s.student_id = p.id and s.last_day >= v_today - 1), 0),
      t.coins, rank() over (order by t.coins desc)
    from public.class_enrollments e
    join public.profiles p on p.id = e.student_id
    cross join lateral (
      select coalesce(sum(c.base_amount), 0)::bigint as coins from public.coin_entries c
      where c.class_id = p_class and c.student_id = p.id and c.earned_on between v_from and v_today) t
    where e.class_id = p_class and e.left_at is null
    order by t.coins desc, p.full_name;
end $$;
revoke execute on function public.class_leaderboard(uuid, text) from public, anon;
grant execute on function public.class_leaderboard(uuid, text) to authenticated, service_role;

-- Balance summed in the database, so a long ledger is never cut by the API row
-- limit. Runs as the caller: RLS decides whose coins can be read.
create function public.coin_balance(p_student uuid) returns bigint
language sql stable set search_path = '' as $$
  select coalesce(sum(amount), 0)::bigint from public.coin_entries where student_id = p_student;
$$;
revoke execute on function public.coin_balance(uuid) from public, anon;
grant execute on function public.coin_balance(uuid) to authenticated, service_role;
