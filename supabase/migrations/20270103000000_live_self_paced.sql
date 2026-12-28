-- Live classroom, second way of working: every student does all the exercises at
-- their own pace. All questions are open from the start; the teacher shows the
-- answers of an exercise to the whole class, which also stops late submissions.
-- Additive only: one new column with a default; no row is changed or removed.

create type public.live_mode as enum ('guided', 'self_paced');
-- guided: the teacher opens one question at a time, as before.
alter table public.live_sessions add column mode public.live_mode not null default 'guided';

-- As before, plus the mode.
create or replace function public.live_room_state(p_session uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', s.id,
    'version', s.version,
    'status', s.status,
    'mode', s.mode,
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

-- Replaced by the same function with one more argument that may be left out.
drop function public.live_create(uuid, uuid, jsonb);
create function public.live_create(p_class uuid, p_class_session uuid, p_questions jsonb, p_mode public.live_mode default 'guided') returns uuid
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
  insert into public.live_sessions (class_id, class_session_id, teacher_id, code, mode, status, started_at)
  values (p_class, p_class_session, auth.uid(), upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6)), p_mode,
    case p_mode when 'self_paced' then 'active' else 'waiting' end::public.live_session_status,
    case p_mode when 'self_paced' then now() end)
  returning id into v_id;
  insert into public.live_questions (live_session_id, question_id, position, snapshot, public_snapshot, state, opened_at)
  select v_id, (q.value ->> 'questionId')::uuid, q.ordinality, q.value -> 'snapshot', q.value -> 'publicSnapshot',
    case p_mode when 'self_paced' then 'open' else 'pending' end::public.live_question_state,
    case p_mode when 'self_paced' then now() end
  from jsonb_array_elements(p_questions) with ordinality q;
  return v_id;
end $$;

-- As before, plus the answers to every question of a self-paced class.
create or replace function public.live_teacher_state(p_session uuid, p_present_within interval) returns jsonb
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
                from public.student_answers a
                where a.live_question_id = s.current_question_id
                  or (s.mode = 'self_paced' and a.live_question_id in (
                    select id from public.live_questions where live_session_id = p_session))));
end $$;

-- As before, but a self-paced class has no current question.
create or replace function public.live_record_answer(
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
  if s.status <> 'active' or q.state <> 'open'
    or (s.mode = 'guided' and s.current_question_id is distinct from q.id) then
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

-- Shows the answers of these questions to the whole class (self-paced only).
-- Repeating it changes nothing.
create function public.live_reveal(p_session uuid, p_questions uuid[]) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  s public.live_sessions;
begin
  -- Waits for answers being stored, and makes later ones wait for this change.
  select * into s from public.live_sessions where id = p_session for update;
  if s.id is null or not public.teaches_class(s.class_id) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if s.mode = 'self_paced' and s.status in ('active', 'paused') then
    update public.live_questions set state = 'revealed', closed_at = now(), revealed_at = now()
    where live_session_id = p_session and id = any (p_questions) and state = 'open';
    if found then
      update public.live_sessions set version = version + 1 where id = p_session;
      perform realtime.send(public.live_room_state(p_session), 'state', public.live_topic(p_session, 'room'), true);
    end if;
  end if;
  return public.live_room_state(p_session);
end $$;

-- Every question of a self-paced class with the signed-in student's own answer.
-- The key is in the content only once the teacher has shown it.
create function public.live_student_work(p_session uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', q.id,
    'revealed', q.state = 'revealed',
    'content', case when q.state = 'revealed' then q.snapshot else q.public_snapshot end,
    'answer', a.answer) order by q.position), '[]')
  from public.live_sessions s
  join public.live_questions q on q.live_session_id = s.id
  left join public.student_answers a on a.live_question_id = q.id and a.student_id = auth.uid()
  where s.id = p_session and s.mode = 'self_paced'
    and public.is_enrolled(s.class_id) and not public.is_device_removed();
$$;

revoke execute on function public.live_create(uuid, uuid, jsonb, public.live_mode) from public, anon;
revoke execute on function public.live_reveal(uuid, uuid[]) from public, anon;
revoke execute on function public.live_student_work(uuid) from public, anon;
grant execute on function public.live_create(uuid, uuid, jsonb, public.live_mode) to authenticated;
grant execute on function public.live_reveal(uuid, uuid[]) to authenticated;
grant execute on function public.live_student_work(uuid) to authenticated;
