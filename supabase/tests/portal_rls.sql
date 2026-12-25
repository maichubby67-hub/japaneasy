-- Permission and integrity checks for the portal migration. Any failure aborts.
\set ON_ERROR_STOP on
create function pg_temp.login(p_user text, p_session text default null) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object(
    'sub', '00000000-0000-0000-0000-0000000000' || p_user, 'session_id', p_session)::text, false);
  select set_config('role', 'authenticated', false);
$$;
create function pg_temp.expect(p_label text, p_sql text, p_want bigint) returns void language plpgsql as $$
declare got bigint;
begin
  execute p_sql into got;
  if got is distinct from p_want then raise exception '% : got %, want %', p_label, got, p_want; end if;
  raise notice 'ok: %', p_label;
end $$;
create function pg_temp.expect_error(p_label text, p_sql text) returns void language plpgsql as $$
begin
  begin execute p_sql;
  exception when others then raise notice 'ok: % (%)', p_label, sqlerrm; return;
  end;
  raise exception '% : was allowed', p_label;
end $$;
-- A write filtered out by RLS touches no row.
create function pg_temp.expect_no_effect(p_label text, p_sql text) returns void language plpgsql as $$
declare n bigint;
begin
  execute p_sql; get diagnostics n = row_count;
  if n <> 0 then raise exception '% : changed % rows', p_label, n; end if;
  raise notice 'ok: %', p_label;
end $$;

-- Existing data survived and was carried over.
select pg_temp.expect('enrollment copied', 'select count(*) from class_enrollments', 1);
select pg_temp.expect('old attempt kept and complete', 'select count(*) from attempts where completed_at is not null', 1);
select pg_temp.expect('classes have the teacher', 'select count(*) from classes where teacher_id is not null', 2);
select pg_temp.expect('50 lessons', 'select count(*) from lessons', 50);

-- Fixtures: teacher t1 owns N4, t2 owns N5; s1 in N4, s2 in N5.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 't1@test.invalid'), ('00000000-0000-0000-0000-0000000000a2', 't2@test.invalid');
update profiles set role = 'teacher' where email like 't_@test.invalid';
update classes set teacher_id = '00000000-0000-0000-0000-0000000000a1' where name = 'N4';
update classes set teacher_id = '00000000-0000-0000-0000-0000000000a2' where name = 'N5';
update profiles set class_id = '00000000-0000-0000-0000-0000000000c2' where email = 's2@test.invalid';
select pg_temp.expect('trigger enrolls', $$select count(*) from class_enrollments where class_id = '00000000-0000-0000-0000-0000000000c2'$$, 1);
insert into class_sessions (id, class_id, lesson, session_no, teach_date) values
  ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-0000000000c1', 26, 1, '2026-12-22'),
  ('00000000-0000-0000-0000-0000000000f2', '00000000-0000-0000-0000-0000000000c2', 2, 1, '2026-12-23');
update assignments set class_session_id = '00000000-0000-0000-0000-0000000000f1';
insert into live_sessions (id, class_id, teacher_id, code, status) values
  ('00000000-0000-0000-0000-000000000011', '00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000a1', '7KQ2MP', 'active');
insert into live_questions (id, live_session_id, question_id, position, snapshot, state) values
  ('00000000-0000-0000-0000-000000000021', '00000000-0000-0000-0000-000000000011', '00000000-0000-0000-0000-0000000000d1', 0, '{}', 'open');
insert into student_answers (id, student_id, question_id, live_question_id, answer, score, max_score) values
  ('00000000-0000-0000-0000-000000000031', '00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000000d1', '00000000-0000-0000-0000-000000000021', '0', 1, 1);
insert into student_devices (student_id, class_id, auth_session_id) values
  ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-000000000041');

-- Integrity
select pg_temp.expect_error('second answer to the same live question', $$insert into student_answers (id, student_id, question_id, live_question_id, answer, score, max_score)
  values (gen_random_uuid(), '00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000000d1', '00000000-0000-0000-0000-000000000021', '1', 0, 1)$$);
select pg_temp.expect_error('retry with the same id', $$insert into student_answers select * from student_answers$$);
select pg_temp.expect_error('two open live sessions in a class', $$insert into live_sessions (class_id, teacher_id, code) values
  ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000a1', 'AAAAAA')$$);
select pg_temp.expect_error('deleting a question with answers', 'delete from questions');

-- Student s1
select pg_temp.login('b1', '00000000-0000-0000-0000-000000000041');
select pg_temp.expect('s1 sees own class', 'select count(*) from classes', 1);
select pg_temp.expect('s1 sees own class sessions', 'select count(*) from class_sessions', 1);
select pg_temp.expect('s1 sees homework of the class', 'select count(*) from assignments', 1);
select pg_temp.expect('s1 sees the live session', 'select count(*) from live_sessions', 1);
select pg_temp.expect('s1 cannot read the bank', 'select count(*) from questions', 0);
select pg_temp.expect('s1 cannot read live questions (answers)', 'select count(*) from live_questions', 0);
select pg_temp.expect('s1 cannot see the live result before reveal', 'select count(*) from student_answers', 0);
select pg_temp.expect('s1 sees no other profile', 'select count(*) from profiles', 1);
select pg_temp.expect('s1 cannot see devices', 'select count(*) from student_devices', 0);
select pg_temp.expect_error('s1 cannot write answers directly', $$insert into student_answers (id, student_id, question_id, live_question_id, answer, score, max_score, attempt_no)
  values (gen_random_uuid(), '00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000000d1', '00000000-0000-0000-0000-000000000021', '0', 1, 1, 2)$$);
select pg_temp.expect_error('s1 cannot become teacher', $$update profiles set role = 'teacher'$$);
select pg_temp.expect_error('s1 cannot rename', $$update profiles set full_name = 'x'$$);
select pg_temp.expect_no_effect('s1 cannot control the live session', $$update live_sessions set status = 'closed'$$);
select pg_temp.expect_no_effect('s1 cannot unlock or re-enroll', 'update class_enrollments set left_at = null');
reset role;
update live_questions set state = 'revealed';
select pg_temp.login('b1', '00000000-0000-0000-0000-000000000041');
select pg_temp.expect('s1 sees the result after reveal', 'select count(*) from student_answers', 1);
reset role;
update student_devices set revoked_at = now();
select pg_temp.login('b1', '00000000-0000-0000-0000-000000000041');
select pg_temp.expect('removed device sees no profile', 'select count(*) from profiles', 0);
select pg_temp.expect('removed device sees no homework', 'select count(*) from assignments', 0);
select pg_temp.expect('removed device sees no answers', 'select count(*) from student_answers', 0);
select pg_temp.login('b1', '00000000-0000-0000-0000-000000000042');
select pg_temp.expect('another device of s1 still works', 'select count(*) from assignments', 1);

-- Student s2, other class
select pg_temp.login('b2');
select pg_temp.expect('s2 sees no N4 homework', 'select count(*) from assignments', 0);
select pg_temp.expect('s2 sees no N4 live session', 'select count(*) from live_sessions', 0);
select pg_temp.expect('s2 sees no answers of s1', 'select count(*) from student_answers', 0);

-- Teacher t1 (N4) and t2 (N5)
select pg_temp.login('a1');
select pg_temp.expect('t1 sees only the N4 class', 'select count(*) from classes', 1);
select pg_temp.expect('t1 sees self and own student', 'select count(*) from profiles', 2);
select pg_temp.expect('t1 sees answers of the class', 'select count(*) from student_answers', 1);
select pg_temp.expect('t1 reads the bank', 'select count(*) from questions', 1);
select pg_temp.expect('t1 sees devices', 'select count(*) from student_devices', 1);
select pg_temp.expect_error('t1 cannot schedule for N5', $$insert into class_sessions (class_id, lesson, session_no, teach_date)
  values ('00000000-0000-0000-0000-0000000000c2', 3, 1, '2026-12-30')$$);
insert into session_reports (class_session_id, results) values ('00000000-0000-0000-0000-0000000000f1', '{}');
select pg_temp.expect_no_effect('a frozen report cannot be edited', $$update session_reports set results = '[]'$$);
select pg_temp.expect_no_effect('a frozen report cannot be deleted', 'delete from session_reports');
select pg_temp.login('a2');
select pg_temp.expect('t2 sees no N4 answers', 'select count(*) from student_answers', 0);
select pg_temp.expect('t2 sees no N4 homework', 'select count(*) from assignments', 0);
select pg_temp.expect('t2 sees no N4 report', 'select count(*) from session_reports', 0);

-- Admin sees everything
select pg_temp.login('a0');
select pg_temp.expect('admin sees all classes', 'select count(*) from classes', 2);
select pg_temp.expect('admin sees answers', 'select count(*) from student_answers', 1);
reset role;
