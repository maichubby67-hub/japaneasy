-- Flashcard progress: who may read and write it. Run after workbooks_rls.sql in
-- the same database.
\set ON_ERROR_STOP on
reset role;
create or replace function pg_temp.login(u text, s text default null) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-0000000000' || u, 'session_id', s)::text, false);
  select set_config('role', 'authenticated', false);
$$;
create or replace function pg_temp.expect(p_label text, p_sql text, p_want text) returns void language plpgsql as $$
declare got text;
begin
  execute p_sql into got;
  if got is distinct from p_want then raise exception '% : got %, want %', p_label, got, p_want; end if;
  raise notice 'ok: %', p_label;
end $$;
create or replace function pg_temp.deny(p_label text, p_sql text) returns void language plpgsql as $$
begin
  begin execute p_sql;
  exception when others then raise notice 'ok: % (%)', p_label, sqlerrm; return;
  end;
  raise exception '% : was allowed', p_label;
end $$;
update class_enrollments set left_at = null where student_id = '00000000-0000-0000-0000-0000000000b1';

create function pg_temp.save(u text, k int) returns text language sql as $$
  select format($f$insert into flashcard_progress (student_id, lesson, deck, known, total)
    values ('00000000-0000-0000-0000-0000000000%s', 2, 'vocab', %s, 10)
    on conflict (student_id, lesson, deck) do update set known = excluded.known$f$, u, k) $$;
create function pg_temp.seen() returns text language sql as $$
  select coalesce(string_agg(right(student_id::text, 2) || ':' || known, ' ' order by student_id), '') from flashcard_progress $$;

select pg_temp.login('b1');
do $$ begin execute pg_temp.save('b1', 3); execute pg_temp.save('b1', 4); end $$;
select pg_temp.expect('a student saves and reads their own progress', 'select pg_temp.seen()', 'b1:4');
select pg_temp.deny('more cards known than there are', pg_temp.save('b1', 11));
select pg_temp.deny('a student cannot write for a classmate', pg_temp.save('b2', 1));
select pg_temp.deny('a student cannot delete progress', 'delete from flashcard_progress');
select pg_temp.deny('a student cannot hand a row to someone else',
  $$update flashcard_progress set student_id = '00000000-0000-0000-0000-0000000000b2'$$);
select pg_temp.login('b2');
select pg_temp.expect('a classmate sees nothing', 'select pg_temp.seen()', '');
select pg_temp.expect('a classmate changes nothing',
  'with u as (update flashcard_progress set known = 0 returning 1) select count(*)::text from u', '0');
select pg_temp.login('a1');
select pg_temp.expect('the class teacher sees their student', 'select pg_temp.seen()', 'b1:4');
select pg_temp.expect('the class teacher changes nothing',
  'with u as (update flashcard_progress set known = 0 returning 1) select count(*)::text from u', '0');
select pg_temp.login('a2');
select pg_temp.expect('another teacher sees nothing', 'select pg_temp.seen()', '');
select pg_temp.login('a0');
select pg_temp.expect('the admin sees every student', 'select pg_temp.seen()', 'b1:4');
select pg_temp.login('b1', '00000000-0000-0000-0000-000000000099');
select pg_temp.expect('a removed device reads nothing', 'select pg_temp.seen()', '');
select pg_temp.deny('a removed device saves nothing', pg_temp.save('b1', 5));
select pg_temp.login('e9');
select pg_temp.deny('an account outside every class saves nothing', pg_temp.save('e9', 1));
reset role;
select set_config('request.jwt.claims', '', false);
set role anon;
select pg_temp.deny('a signed-out visitor cannot read progress', 'select 1 from public.flashcard_progress');
reset role;
\echo flashcards_rls passed
