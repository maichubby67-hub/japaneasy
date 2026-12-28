-- Self-paced live class: every question is open at once, answers are shown by
-- the teacher only. Run after live_rls.sql in the same database and session setup.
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
create function pg_temp.record(p_id text, p_question uuid, p_student text) returns text language sql as $$
  select public.live_record_answer(('00000000-0000-0000-0000-0000000006' || p_id)::uuid, p_question,
    ('00000000-0000-0000-0000-0000000000' || p_student)::uuid, null, '0', 1, 1);
$$;
create temp table own (id uuid, q1 uuid, q2 uuid);
grant select on own to authenticated;

select pg_temp.login('a1');
select set_config('test.own', public.live_create('00000000-0000-0000-0000-0000000000c1', null, (
  select jsonb_agg(jsonb_build_object('questionId', '00000000-0000-0000-0000-0000000000d1',
    'snapshot', jsonb_build_object('key', 'secret', 'n', n), 'publicSnapshot', jsonb_build_object('n', n)))
  from generate_series(1, 2) n), 'self_paced')::text, false);
reset role;
insert into own select l.id, (select id from live_questions where live_session_id = l.id and position = 1),
  (select id from live_questions where live_session_id = l.id and position = 2)
from live_sessions l where l.id = current_setting('test.own')::uuid;

-- Work at once, in any order
select pg_temp.login('b1');
select pg_temp.expect('the class runs from the start', $$select public.live_student_state() #>> '{room,status}'$$, 'active');
select pg_temp.expect('the student knows the mode', $$select public.live_student_state() #>> '{room,mode}'$$, 'self_paced');
select pg_temp.expect('every question, no key', $$select public.live_student_work(id)::text not like '%secret%'
  and jsonb_array_length(public.live_student_work(id)) = 2 from own$$, 'true');
select pg_temp.deny('a student cannot show the answers', 'select public.live_reveal(id, array[q1]) from own');
reset role;
select pg_temp.expect('the second question first', $$select pg_temp.record('01', q2, 'b1') from own$$, 'recorded');
select pg_temp.expect('the same again', $$select pg_temp.record('01', q2, 'b1') from own$$, 'already_recorded');
select pg_temp.expect('a student of another class', $$select pg_temp.record('02', q1, 'b2') from own$$, 'not_allowed');
select pg_temp.login('b1');
select pg_temp.expect('own answer, still no key', $$select (w -> 1 ->> 'answer') || (w::text like '%secret%')
  from own, public.live_student_work(id) w$$, '0false');
select pg_temp.expect('nor the score row', 'select count(*)::text from student_answers a join own on a.live_question_id = q2', '0');
select pg_temp.login('b2');
select pg_temp.expect('another class sees nothing', 'select public.live_student_work(id)::text from own', '[]');
select pg_temp.login('b1', '00000000-0000-0000-0000-000000000099');
select pg_temp.expect('a removed device sees nothing', 'select public.live_student_work(id)::text from own', '[]');

-- The teacher sees every answer, then shows the key of one exercise
select pg_temp.login('a2');
select pg_temp.deny('another teacher cannot show the answers', 'select public.live_reveal(id, array[q1]) from own');
select pg_temp.login('a1');
select pg_temp.expect('all answers', $$select jsonb_array_length(public.live_teacher_state(id, '1 minute') -> 'answers')::text from own$$, '1');
select pg_temp.expect('pause', $$select public.live_control(id, 'pause') ->> 'status' from own$$, 'paused');
reset role;
select pg_temp.expect('no answer while paused', $$select pg_temp.record('03', q1, 'b1') from own$$, 'closed');
select pg_temp.login('a1');
select pg_temp.expect('resume', $$select public.live_control(id, 'resume') ->> 'status' from own$$, 'active');
select pg_temp.expect('show the answers', $$select public.live_reveal(id, array[q2]) ->> 'version' from own$$, '3');
select pg_temp.expect('again changes nothing', $$select public.live_reveal(id, array[q2]) ->> 'version' from own$$, '3');
select pg_temp.login('b1');
select pg_temp.expect('only that key arrives', $$select ((w -> 0 -> 'content') ? 'key')::text || (w -> 1 #>> '{content,key}')
  from own, public.live_student_work(id) w$$, 'falsesecret');
reset role;
select pg_temp.expect('the other question is still open', $$select pg_temp.record('04', q1, 'b1') from own$$, 'recorded');
insert into class_enrollments (class_id, student_id) values
  ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000b2') on conflict do nothing;
update class_enrollments set left_at = null where class_id = '00000000-0000-0000-0000-0000000000c1' and student_id = '00000000-0000-0000-0000-0000000000b2';
select pg_temp.expect('too late once the key is shown', $$select pg_temp.record('05', q2, 'b2') from own$$, 'closed');
select pg_temp.login('a1');
select pg_temp.expect('end', $$select public.live_control(id, 'end') ->> 'status' from own$$, 'completed');
reset role;
select pg_temp.expect('no answer after the end', $$select pg_temp.record('06', q1, 'b2') from own$$, 'closed');
