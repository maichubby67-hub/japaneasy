-- A private 4-digit code per student, needed to enter under a name on a new
-- device, and the avatar a student picks. Additive only.

-- The code stays readable for the teacher, who hands it out. Nobody else can
-- read it: students have no policy here, and the server checks it.
create table public.student_pins (
  student_id   uuid primary key references public.profiles (id) on delete cascade,
  -- gen_random_uuid() is a secure random source; random() is not.
  pin          text not null default lpad(
                 ((('x' || left(replace(gen_random_uuid()::text, '-', ''), 8))::bit(32)::bigint) % 10000)::text, 4, '0')
               check (pin ~ '^[0-9]{4}$'),
  failed_count integer not null default 0 check (failed_count >= 0), -- wrong codes since the last right one
  locked_until timestamptz                                           -- no code is checked before this time
);
alter table public.student_pins enable row level security;
create policy "admin read" on public.student_pins for select using (public.is_admin());
create policy "teacher own students" on public.student_pins for select using (public.teaches_student(student_id));
-- No write policy: codes change only through the server.
grant select on public.student_pins to authenticated;
revoke insert, update, delete, truncate on public.student_pins from authenticated;
revoke all on public.student_pins from anon;
grant select, insert, update, delete on public.student_pins to service_role;

-- Everyone enrolled has a code, however they were added.
insert into public.student_pins (student_id)
select distinct student_id from public.class_enrollments
on conflict do nothing;

create function public.give_student_pin() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.student_pins (student_id) values (new.student_id) on conflict do nothing;
  return new;
end $$;
create trigger give_student_pin after insert on public.class_enrollments
  for each row execute function public.give_student_pin();

-- Checks one guess. The row lock makes simultaneous guesses count one by one,
-- so the limit cannot be passed by sending many at once. After the free tries
-- are used up, every further wrong code closes the name for the full wait again.
create function public.check_student_pin(p_student uuid, p_pin text, p_free_tries integer, p_wait interval)
returns text -- 'ok', 'wrong' or 'locked'
language plpgsql security definer set search_path = '' as $$
declare v public.student_pins;
begin
  select * into v from public.student_pins where student_id = p_student for update;
  if not found then return 'wrong'; end if;
  if v.locked_until > now() then return 'locked'; end if;
  if v.pin = p_pin then
    update public.student_pins set failed_count = 0, locked_until = null where student_id = p_student;
    return 'ok';
  end if;
  update public.student_pins
  set failed_count = v.failed_count + 1,
      locked_until = case when v.failed_count + 1 >= p_free_tries then now() + p_wait end
  where student_id = p_student;
  return case when v.failed_count + 1 >= p_free_tries then 'locked' else 'wrong' end;
end $$;
revoke execute on function public.check_student_pin(uuid, text, integer, interval) from public, anon, authenticated;
grant execute on function public.check_student_pin(uuid, text, integer, interval) to service_role;

-- A new code also opens the name again.
create function public.renew_student_pin(p_student uuid) returns void
language sql security definer set search_path = '' as $$
  insert into public.student_pins (student_id) values (p_student)
  on conflict (student_id) do update set pin = excluded.pin, failed_count = 0, locked_until = null;
$$;
revoke execute on function public.renew_student_pin(uuid) from public, anon, authenticated;
grant execute on function public.renew_student_pin(uuid) to service_role;

-- Name of a picture in public/illustrations/sylvanian; null = none picked yet.
-- Students may already update their own profile row; name, role, class and email stay guarded.
alter table public.profiles
  add column avatar text check (avatar ~ '^[a-z][a-z-]{0,39}$');
