-- Uploaded homework: everyone reads the lessons, only the admin changes them.
-- Run after live_rls.sql in the same database.
\set ON_ERROR_STOP on
reset role;
create function pg_temp.login(u text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-0000000000' || u)::text, false);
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
grant usage on schema storage to authenticated, anon;
grant select, insert on storage.objects to authenticated, anon;

select id as admin_id from profiles where role = 'admin' limit 1 \gset
select set_config('request.jwt.claims', json_build_object('sub', :'admin_id')::text, false);
set role authenticated;
insert into workbook_parts (lesson, part_id, content, file_name) values (28, 'rb', '{"id":"rb"}', 'bai28.zip');
insert into workbook_parts (lesson, part_id, content, file_name) values (28, 'rb', '{"id":"rb","v":2}', 'bai28.zip')
  on conflict (lesson, part_id) do update set content = excluded.content;
select pg_temp.expect('admin replaces a part', $$select content ->> 'v' from workbook_parts$$, '2');
select pg_temp.deny('part ids stay plain', $$insert into workbook_parts (lesson, part_id, content, file_name) values (28, '../x', '{}', 'x')$$);
select pg_temp.deny('lesson 51 does not exist', $$insert into workbook_parts (lesson, part_id, content, file_name) values (51, 'rb', '{}', 'x')$$);
insert into storage.objects (bucket_id) values ('workbook-images');
select pg_temp.expect('admin stores a picture', $$select count(*) from storage.objects where bucket_id = 'workbook-images'$$, '1');

select pg_temp.login('b1');
select pg_temp.expect('student reads', 'select count(*) from workbook_parts', '1');
select pg_temp.deny('student adds', $$insert into workbook_parts (lesson, part_id, content, file_name) values (29, 'rb', '{}', 'x')$$);
update workbook_parts set file_name = 'hacked';
delete from workbook_parts;
select pg_temp.expect('student changes nothing', 'select file_name from workbook_parts', 'bai28.zip');
select pg_temp.deny('student stores a picture', $$insert into storage.objects (bucket_id) values ('workbook-images')$$);

reset role;
select set_config('request.jwt.claims', '', false);
set role anon;
select pg_temp.expect('visitor reads', 'select count(*) from workbook_parts', '1');
select pg_temp.deny('visitor adds', $$insert into workbook_parts (lesson, part_id, content, file_name) values (29, 'rb', '{}', 'x')$$);
select pg_temp.deny('visitor deletes', 'delete from workbook_parts');
reset role;
