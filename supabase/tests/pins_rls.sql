-- Private codes: who can read them, and the limit on wrong guesses.
-- Run after portal_rls.sql in the same kind of throwaway database.
\set ON_ERROR_STOP on
reset role;
create function pg_temp.login(u text, s text default null) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-0000000000' || u, 'session_id', s)::text, false);
  select set_config('role', 'authenticated', false);
$$;
create function pg_temp.expect(p_label text, p_sql text, p_want text) returns void language plpgsql as $$
declare got text;
begin
  execute p_sql into got;
  if got is distinct from p_want then raise exception '% : got %, want %', p_label, got, p_want; end if;
  raise notice 'ok: %', p_label;
end $$;
create function pg_temp.deny(p_label text, p_sql text) returns void language plpgsql as $$
begin
  begin execute p_sql;
  exception when others then raise notice 'ok: % (%)', p_label, sqlerrm; return;
  end;
  raise exception '% : was allowed', p_label;
end $$;
create function pg_temp.guess(p_pin text) returns text language sql as $$
  select public.check_student_pin('00000000-0000-0000-0000-0000000000b1', p_pin, 3, '15 minutes');
$$;

select pg_temp.expect('every enrolled student has a code',
  'select count(*) = 0 from class_enrollments e where not exists (select from student_pins p where p.student_id = e.student_id)', 'true');
update student_pins set pin = '0427' where student_id = '00000000-0000-0000-0000-0000000000b1';

-- Guessing
select pg_temp.expect('right code', $$select pg_temp.guess('0427')$$, 'ok');
select pg_temp.expect('wrong code', $$select pg_temp.guess('0000')$$, 'wrong');
select pg_temp.expect('right code clears the count', $$select pg_temp.guess('0427')$$, 'ok');
select pg_temp.expect('wrong 1', $$select pg_temp.guess('0000')$$, 'wrong');
select pg_temp.expect('wrong 2', $$select pg_temp.guess('0000')$$, 'wrong');
select pg_temp.expect('wrong 3 closes the name', $$select pg_temp.guess('0000')$$, 'locked');
select pg_temp.expect('right code while closed', $$select pg_temp.guess('0427')$$, 'locked');
update student_pins set locked_until = now() - interval '1 second' where student_id = '00000000-0000-0000-0000-0000000000b1';
select pg_temp.expect('one wrong code after the wait closes it again', $$select pg_temp.guess('0000')$$, 'locked');
select public.renew_student_pin('00000000-0000-0000-0000-0000000000b1');
select pg_temp.expect('a new code opens the name', $$select locked_until is null and failed_count = 0 from student_pins
  where student_id = '00000000-0000-0000-0000-0000000000b1'$$, 'true');
select pg_temp.expect('unknown student', $$select public.check_student_pin(gen_random_uuid(), '0000', 3, '15 minutes')$$, 'wrong');

-- Student
select pg_temp.login('b1', '00000000-0000-0000-0000-000000000042');
select pg_temp.expect('student reads no code, not even their own', 'select count(*) from student_pins', '0');
select pg_temp.deny('student changes a code', $$update student_pins set pin = '1111'$$);
select pg_temp.deny('student guesses past the server', $$select pg_temp.guess('0000')$$);
select pg_temp.deny('student renews a code', $$select public.renew_student_pin('00000000-0000-0000-0000-0000000000b1')$$);
update profiles set avatar = 'lily-bunny' where id = '00000000-0000-0000-0000-0000000000b1';
select pg_temp.expect('student picks an avatar', 'select avatar from profiles', 'lily-bunny');
select pg_temp.deny('avatar is only a picture name', $$update profiles set avatar = 'https://example.test/x.png'$$);

-- Teachers and the public
select pg_temp.login('a1');
select pg_temp.expect('t1 reads the codes of the class', 'select count(*) from student_pins', '2');
select pg_temp.deny('t1 cannot write a code directly', $$update student_pins set pin = '1111'$$);
select pg_temp.login('a2');
select pg_temp.expect('t2 sees no code of N4', $$select count(*) from student_pins where student_id = '00000000-0000-0000-0000-0000000000b1'$$, '0');
reset role;
set role anon;
select pg_temp.deny('visitor reads codes', 'select count(*) from student_pins');
reset role;
