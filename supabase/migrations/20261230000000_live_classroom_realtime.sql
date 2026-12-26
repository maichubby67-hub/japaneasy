-- Live classroom: the functions that run a live class and the private Realtime
-- channels it is sent over. Additive only: one new column on the still unused
-- live_questions table; no row is changed or removed.
--
-- The database is the only authority. Every change happens in one transaction
-- that also sends the complete new room state, so a missed message is repaired
-- by the next one, or by reading the state again.
--   live:<id>:room     the class: room state, never an answer before the reveal
--   live:<id>:teacher  the teacher only: submitted answers and who joined

-- What students may see of a question: the same content without its answers.
alter table public.live_questions add column public_snapshot jsonb not null default '{}';

-- Room state --------------------------------------------------------------
create function public.live_room_state(p_session uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', s.id,
    'version', s.version,
    'status', s.status,
    'count', (select count(*) from public.live_questions where live_session_id = s.id),
    'question', case when q.id is not null then jsonb_build_object(
      'id', q.id,
      'position', q.position,
      'state', q.state,
      'content', case when q.state = 'revealed' then q.snapshot else q.public_snapshot end
    ) end)
  from public.live_sessions s
  left join public.live_questions q on q.id = s.current_question_id
  where s.id = p_session;
$$;

create function public.live_topic(p_session uuid, p_audience text) returns text
language sql immutable set search_path = '' as $$ select 'live:' || p_session || ':' || p_audience $$;

-- Teacher -----------------------------------------------------------------
-- p_questions: [{"questionId", "snapshot", "publicSnapshot"}] in the order they are asked.
create function public.live_create(p_class uuid, p_class_session uuid, p_questions jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
begin
  if not public.teaches_class(p_class) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if p_class_session is not null and not exists (
    select 1 from public.class_sessions where id = p_class_session and class_id = p_class) then
    raise exception 'session belongs to another class' using errcode = '22023';
  end if;
  if jsonb_typeof(p_questions) is distinct from 'array' or jsonb_array_length(p_questions) = 0 then
    raise exception 'no questions' using errcode = '22023';
  end if;
  insert into public.live_sessions (class_id, class_session_id, teacher_id, code)
  values (p_class, p_class_session, auth.uid(), upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6)))
  returning id into v_id;
  insert into public.live_questions (live_session_id, question_id, position, snapshot, public_snapshot)
  select v_id, (q.value ->> 'questionId')::uuid, q.ordinality, q.value -> 'snapshot', q.value -> 'publicSnapshot'
  from jsonb_array_elements(p_questions) with ordinality q;
  return v_id;
end $$;

-- Repeating an action that already happened (double click, retry) changes nothing.
create function public.live_control(p_session uuid, p_action text, p_question uuid default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  s public.live_sessions;
  v_changed integer := 0;
begin
  -- Waits for answers being stored, and makes later ones wait for this change.
  select * into s from public.live_sessions where id = p_session for update;
  if s.id is null or not public.teaches_class(s.class_id) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if s.status in ('completed', 'closed') then
    return public.live_room_state(p_session);
  end if;

  if p_action = 'open' then
    update public.live_questions set state = 'open', opened_at = coalesce(opened_at, now()), closed_at = null
    where id = p_question and live_session_id = p_session and state in ('pending', 'closed');
    get diagnostics v_changed = row_count;
    if v_changed > 0 then
      update public.live_questions set state = 'closed', closed_at = now()
      where live_session_id = p_session and state = 'open' and id <> p_question;
      update public.live_sessions
      set status = 'active', current_question_id = p_question, started_at = coalesce(started_at, now())
      where id = p_session;
    end if;
  elsif p_action = 'close' then
    update public.live_questions set state = 'closed', closed_at = now()
    where id = s.current_question_id and id = p_question and state = 'open';
    get diagnostics v_changed = row_count;
  elsif p_action = 'reveal' then
    update public.live_questions
    set state = 'revealed', closed_at = coalesce(closed_at, now()), revealed_at = now()
    where id = s.current_question_id and id = p_question and state in ('open', 'closed');
    get diagnostics v_changed = row_count;
  elsif p_action = 'pause' then
    update public.live_sessions set status = 'paused' where id = p_session and status = 'active';
    get diagnostics v_changed = row_count;
  elsif p_action = 'resume' then
    update public.live_sessions set status = 'active' where id = p_session and status = 'paused';
    get diagnostics v_changed = row_count;
  elsif p_action = 'end' then
    update public.live_questions set state = 'closed', closed_at = now()
    where live_session_id = p_session and state = 'open';
    update public.live_sessions set status = 'completed', ended_at = now() where id = p_session;
    v_changed := 1;
  else
    raise exception 'unknown action' using errcode = '22023';
  end if;

  if v_changed > 0 then
    update public.live_sessions set version = version + 1 where id = p_session;
    perform realtime.send(public.live_room_state(p_session), 'state', public.live_topic(p_session, 'room'), true);
  end if;
  return public.live_room_state(p_session);
end $$;

-- Everything on the control screen that changes while the class runs.
-- p_present_within: a student seen this recently counts as connected.
create function public.live_teacher_state(p_session uuid, p_present_within interval) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  s public.live_sessions;
begin
  select * into s from public.live_sessions where id = p_session;
  if s.id is null or not public.teaches_class(s.class_id) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'room', public.live_room_state(p_session),
    'questions', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'state', state) order by position), '[]')
                  from public.live_questions where live_session_id = p_session),
    'connected', (select coalesce(jsonb_agg(student_id), '[]') from public.live_participants
                  where live_session_id = p_session and last_seen_at > now() - p_present_within),
    'answers', (select coalesce(jsonb_agg(jsonb_build_object(
                  'liveQuestionId', live_question_id, 'studentId', student_id,
                  'answer', answer, 'score', score, 'maxScore', max_score)), '[]')
                from public.student_answers where live_question_id = s.current_question_id));
end $$;

-- Student ----------------------------------------------------------------
-- The live class of the signed-in student and their own answer; null when no
-- class is running. Asking again regularly is what keeps them "connected".
-- p_session: the class being followed, still returned after it has ended
-- unless a new one is running.
create function public.live_student_state(p_session uuid default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  s public.live_sessions;
  v_mine jsonb;
begin
  if auth.uid() is null or public.is_device_removed() then return null; end if;
  select l.* into s from public.live_sessions l
  where public.is_enrolled(l.class_id)
    and (l.id = p_session or l.status in ('waiting', 'active', 'paused'))
  order by (l.status in ('waiting', 'active', 'paused')) desc, l.created_at desc limit 1;
  if s.id is null then return null; end if;

  if s.status in ('waiting', 'active', 'paused') then
    insert into public.live_participants (live_session_id, student_id) values (s.id, auth.uid())
    on conflict do nothing;
    if found then
      perform realtime.send(jsonb_build_object('studentId', auth.uid()), 'joined', public.live_topic(s.id, 'teacher'), true);
    else
      update public.live_participants set last_seen_at = now()
      where live_session_id = s.id and student_id = auth.uid();
    end if;
  end if;

  select jsonb_build_object('liveQuestionId', live_question_id, 'answer', answer) into v_mine
  from public.student_answers where live_question_id = s.current_question_id and student_id = auth.uid();
  return jsonb_build_object('room', public.live_room_state(s.id), 'mine', v_mine);
end $$;

-- Called by the live-answer Edge Function after grading. One answer per
-- student and question: a repeated request reports the stored one.
create function public.live_record_answer(
  p_id uuid, p_live_question uuid, p_student uuid, p_auth_session uuid,
  p_answer jsonb, p_score integer, p_max_score integer
) returns text
language plpgsql security definer set search_path = '' as $$
declare
  s public.live_sessions;
  q public.live_questions;
begin
  select l.* into s from public.live_sessions l
  join public.live_questions lq on lq.live_session_id = l.id
  where lq.id = p_live_question
  for share of l;
  if s.id is null
    or not exists (select 1 from public.class_enrollments
                   where class_id = s.class_id and student_id = p_student and left_at is null)
    or exists (select 1 from public.student_devices
               where auth_session_id = p_auth_session and revoked_at is not null) then
    return 'not_allowed';
  end if;
  if exists (select 1 from public.student_answers
             where live_question_id = p_live_question and student_id = p_student) then
    return 'already_recorded';
  end if;
  -- Read after the lock, so a question closed meanwhile is seen as closed.
  select * into q from public.live_questions where id = p_live_question;
  if s.status <> 'active' or q.state <> 'open' or s.current_question_id is distinct from q.id then
    return 'closed';
  end if;

  insert into public.student_answers (id, student_id, question_id, live_question_id, answer, score, max_score)
  values (p_id, p_student, q.question_id, q.id, p_answer, p_score, p_max_score)
  on conflict do nothing;
  if not found then return 'already_recorded'; end if;
  perform realtime.send(jsonb_build_object(
    'liveQuestionId', q.id, 'studentId', p_student, 'answer', p_answer, 'score', p_score, 'maxScore', p_max_score),
    'answer', public.live_topic(s.id, 'teacher'), true);
  return 'recorded';
end $$;

-- Who may call what ------------------------------------------------------
revoke execute on function public.live_room_state(uuid) from public, anon, authenticated;
revoke execute on function public.live_topic(uuid, text) from public, anon;
revoke execute on function public.live_create(uuid, uuid, jsonb) from public, anon;
revoke execute on function public.live_control(uuid, text, uuid) from public, anon;
revoke execute on function public.live_teacher_state(uuid, interval) from public, anon;
revoke execute on function public.live_student_state(uuid) from public, anon;
revoke execute on function public.live_record_answer(uuid, uuid, uuid, uuid, jsonb, integer, integer)
  from public, anon, authenticated;
grant execute on function public.live_topic(uuid, text) to authenticated;
grant execute on function public.live_create(uuid, uuid, jsonb) to authenticated;
grant execute on function public.live_control(uuid, text, uuid) to authenticated;
grant execute on function public.live_teacher_state(uuid, interval) to authenticated;
grant execute on function public.live_student_state(uuid) to authenticated;
grant execute on function public.live_record_answer(uuid, uuid, uuid, uuid, jsonb, integer, integer) to service_role;

-- Channels: listening only. Nobody but the database can send on them.
create policy "live class room" on realtime.messages for select to authenticated
  using (extension = 'broadcast' and not public.is_device_removed() and exists (
    select 1 from public.live_sessions l
    where realtime.topic() = public.live_topic(l.id, 'room')
      and (public.is_enrolled(l.class_id) or public.teaches_class(l.class_id))));
create policy "live class teacher" on realtime.messages for select to authenticated
  using (extension = 'broadcast' and exists (
    select 1 from public.live_sessions l
    where realtime.topic() = public.live_topic(l.id, 'teacher') and public.teaches_class(l.class_id)));
