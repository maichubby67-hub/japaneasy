-- Private lesson homework: who may read and change it. Run after live_rls.sql
-- in the same database.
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

grant usage on schema storage to anon, authenticated;
grant select, insert, update, delete on storage.objects to anon, authenticated;
insert into workbooks (id, lesson, outline, content) values ('bai-2', 2, '{}', '{}');
insert into storage.objects (bucket_id) values ('workbook-images');
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000e9', 'stranger@example.com') on conflict do nothing;
create temp view seen as select (select count(*) from public.workbooks)::text || '/' ||
  (select count(*) from storage.objects where bucket_id = 'workbook-images')::text as n;
alter view seen set (security_invoker = on);
grant select on seen to anon, authenticated;

select pg_temp.login('b1');
select pg_temp.expect('a student in a class reads lessons and pictures', 'select n from seen', '1/1');
select pg_temp.deny('a student cannot add a lesson', $$insert into workbooks (id, lesson, outline, content) values ('bai-3', 3, '{}', '{}')$$);
select pg_temp.deny('a student cannot add a picture', $$insert into storage.objects (bucket_id) values ('workbook-images')$$);
select pg_temp.expect('a student cannot change a lesson',
  $$with u as (update workbooks set content = '[]' returning 1) select count(*) from u$$, '0');
select pg_temp.login('b1', '00000000-0000-0000-0000-000000000099');
select pg_temp.expect('a removed device reads nothing', 'select n from seen', '0/0');
select pg_temp.login('e9');
select pg_temp.expect('an account outside every class reads nothing', 'select n from seen', '0/0');
reset role;
update class_enrollments set left_at = now() where student_id = '00000000-0000-0000-0000-0000000000b1';
select pg_temp.login('b1');
select pg_temp.expect('a student who left reads nothing', 'select n from seen', '0/0');
reset role;
select set_config('request.jwt.claims', '', false);
set role anon;
select pg_temp.deny('a signed-out visitor cannot read lessons', 'select count(*) from public.workbooks');
select pg_temp.expect('a signed-out visitor sees no pictures', 'select count(*)::text from storage.objects', '0');
reset role;
\echo workbooks_rls passed
