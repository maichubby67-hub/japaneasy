-- Live classroom: who may run a class, listen to it and answer, and what a
-- repeated or late request does. Run after pins_rls.sql in the same database.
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

-- Fixtures: the live class of portal_rls.sql is over; s1 keeps one working device.
update live_sessions set status = 'completed';
insert into class_enrollments (class_id, student_id) values
  ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000b1') on conflict do nothing;
update class_enrollments set left_at = null where student_id = '00000000-0000-0000-0000-0000000000b1';
delete from class_enrollments where class_id = '00000000-0000-0000-0000-0000000000c1' and student_id = '00000000-0000-0000-0000-0000000000b2';
insert into student_devices (student_id, class_id, auth_session_id, revoked_at) values
  ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-000000000099', now());
create temp table live (id uuid, q1 uuid, q2 uuid);
grant select on live to authenticated;
create function pg_temp.create_live(p_class text) returns uuid language sql as $$
  select public.live_create(('00000000-0000-0000-0000-0000000000' || p_class)::uuid, null, (
    select jsonb_agg(jsonb_build_object('questionId', '00000000-0000-0000-0000-0000000000d1',
      'snapshot', jsonb_build_object('key', 'secret', 'n', n), 'publicSnapshot', jsonb_build_object('n', n)))
    from generate_series(1, 2) n));
$$;
create function pg_temp.record(p_id text, p_question uuid, p_student text, p_device text default null) returns text language sql as $$
  select public.live_record_answer(('00000000-0000-0000-0000-0000000005' || p_id)::uuid, p_question,
    ('00000000-0000-0000-0000-0000000000' || p_student)::uuid, p_device::uuid, '0', 1, 1);
$$;
create function pg_temp.audience(p_topic text) returns text language sql as $$
  select set_config('realtime.topic', p_topic, false);
  select (count(*) > 0)::text from realtime.messages where topic = p_topic;
$$;

-- Opening a class
select pg_temp.login('b1');
select pg_temp.deny('a student cannot open a class', $$select pg_temp.create_live('c1')$$);
select pg_temp.login('a2');
select pg_temp.deny('another teacher cannot open this class', $$select pg_temp.create_live('c1')$$);
select pg_temp.login('a1');
select pg_temp.deny('a class needs questions',
  $$select public.live_create('00000000-0000-0000-0000-0000000000c1', null, '[]')$$);
select pg_temp.deny('the linked session must be of this class', $$select public.live_create('00000000-0000-0000-0000-0000000000c1',
  '00000000-0000-0000-0000-0000000000f2', '[{"questionId":"00000000-0000-0000-0000-0000000000d1","snapshot":{},"publicSnapshot":{}}]')$$);
select set_config('test.live', pg_temp.create_live('c1')::text, false);
select pg_temp.deny('one open class at a time', $$select pg_temp.create_live('c1')$$);
reset role;
insert into live select l.id, (select id from live_questions where live_session_id = l.id and position = 1),
  (select id from live_questions where live_session_id = l.id and position = 2)
from live_sessions l where l.id = current_setting('test.live')::uuid;

-- Before the first question
select pg_temp.expect('too early to answer', 'select pg_temp.record(''01'', q1, ''b1'') from live', 'closed');
select pg_temp.login('b1');
select pg_temp.expect('the student finds the class', $$select public.live_student_state() #>> '{room,status}'$$, 'waiting');
select pg_temp.deny('a student cannot open a question', $$select public.live_control(id, 'open', q1) from live$$);
select pg_temp.deny('a student cannot read the teacher state', $$select public.live_teacher_state(id, '1 minute') from live$$);
select pg_temp.deny('a student cannot store a score', $$select pg_temp.record('02', q1, 'b1') from live$$);
select pg_temp.deny('nobody reads the room state directly', 'select public.live_room_state(id) from live');
select pg_temp.login('b2');
select pg_temp.expect('a student of another class finds nothing',
  $$select (public.live_student_state(id) is null)::text from live$$, 'true');
select pg_temp.login('b1', '00000000-0000-0000-0000-000000000099');
select pg_temp.expect('a removed device finds nothing', 'select (public.live_student_state() is null)::text', 'true');

-- Open, answer, close, reveal
select pg_temp.login('a2');
select pg_temp.deny('another teacher cannot control the class', $$select public.live_control(id, 'open', q1) from live$$);
select pg_temp.login('a1');
select pg_temp.expect('the student counts as connected',
  $$select public.live_teacher_state(id, '1 minute') ->> 'connected' from live$$, '["00000000-0000-0000-0000-0000000000b1"]');
select pg_temp.expect('open', $$select public.live_control(id, 'open', q1) #>> '{question,state}' from live$$, 'open');
select pg_temp.expect('opening again changes nothing', $$select public.live_control(id, 'open', q1) ->> 'version' from live$$, '1');
select pg_temp.expect('no answer key while open',
  $$select public.live_control(id, 'open', q1) #>> '{question,content}' from live$$, '{"n": 1}');
reset role;
select pg_temp.expect('a student of another class', $$select pg_temp.record('03', q1, 'b2') from live$$, 'not_allowed');
select pg_temp.expect('a removed device',
  $$select pg_temp.record('04', q1, 'b1', '00000000-0000-0000-0000-000000000099') from live$$, 'not_allowed');
select pg_temp.expect('a question that is not open', $$select pg_temp.record('05', q2, 'b1') from live$$, 'closed');
select pg_temp.expect('answer', $$select pg_temp.record('06', q1, 'b1') from live$$, 'recorded');
select pg_temp.expect('the same request again', $$select pg_temp.record('06', q1, 'b1') from live$$, 'already_recorded');
select pg_temp.expect('a second answer', $$select pg_temp.record('07', q1, 'b1') from live$$, 'already_recorded');
select pg_temp.expect('stored once', 'select count(*)::text from student_answers a join live on a.live_question_id = q1', '1');
select pg_temp.login('b1');
select pg_temp.expect('the student sees their answer', $$select public.live_student_state() #>> '{mine,answer}'$$, '0');
select pg_temp.expect('but no score', $$select (public.live_student_state() -> 'mine' ? 'score')::text$$, 'false');
select pg_temp.expect('nor the score row', 'select count(*)::text from student_answers a join live on a.live_question_id = q1', '0');
select pg_temp.login('a1');
select pg_temp.expect('pause', $$select public.live_control(id, 'pause') ->> 'status' from live$$, 'paused');
select pg_temp.expect('resume', $$select public.live_control(id, 'resume') ->> 'status' from live$$, 'active');
select pg_temp.expect('a late close of another question changes nothing',
  $$select public.live_control(id, 'close', q2) #>> '{question,state}' from live$$, 'open');
select pg_temp.expect('close', $$select public.live_control(id, 'close', q1) #>> '{question,state}' from live$$, 'closed');
select pg_temp.expect('reveal', $$select public.live_control(id, 'reveal', q1) #>> '{question,content,key}' from live$$, 'secret');
select pg_temp.expect('a revealed question cannot be opened again',
  $$select public.live_control(id, 'open', q1) #>> '{question,state}' from live$$, 'revealed');
select pg_temp.deny('unknown action', $$select public.live_control(id, 'delete', q1) from live$$);

-- Channels
select pg_temp.expect('teacher hears the room', $$select pg_temp.audience('live:' || id || ':room') from live$$, 'true');
select pg_temp.expect('teacher hears the answers', $$select pg_temp.audience('live:' || id || ':teacher') from live$$, 'true');
select pg_temp.login('b1');
select pg_temp.expect('student hears the room', $$select pg_temp.audience('live:' || id || ':room') from live$$, 'true');
select pg_temp.expect('student does not hear the answers', $$select pg_temp.audience('live:' || id || ':teacher') from live$$, 'false');
select pg_temp.deny('student cannot send', $$insert into realtime.messages (topic, extension) select 'live:' || id || ':room', 'broadcast' from live$$);
select pg_temp.login('b2');
select pg_temp.expect('another class hears nothing', $$select pg_temp.audience('live:' || id || ':room') from live$$, 'false');
select pg_temp.login('b1', '00000000-0000-0000-0000-000000000099');
select pg_temp.expect('a removed device hears nothing', $$select pg_temp.audience('live:' || id || ':room') from live$$, 'false');
select pg_temp.login('a2');
select pg_temp.expect('another teacher hears nothing', $$select pg_temp.audience('live:' || id || ':teacher') from live$$, 'false');

-- End
select pg_temp.login('a1');
select pg_temp.expect('end', $$select public.live_control(id, 'end') ->> 'status' from live$$, 'completed');
select pg_temp.expect('nothing opens after the end', $$select public.live_control(id, 'open', q2) ->> 'status' from live$$, 'completed');
select pg_temp.login('b1');
select pg_temp.expect('no class is running', 'select (public.live_student_state() is null)::text', 'true');
select pg_temp.expect('the student sees that it ended', $$select public.live_student_state(id) #>> '{room,status}' from live$$, 'completed');
reset role;
select pg_temp.expect('no answer after the end', $$select pg_temp.record('08', q2, 'b1') from live$$, 'closed');
