-- Run after portal_rls.sql in the same kind of throwaway database.
\set ON_ERROR_STOP on
reset role;
create function pg_temp.login(u text, s text default null) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub','00000000-0000-0000-0000-0000000000'||u,'session_id',s)::text,false);
  select set_config('role','authenticated',false); $$;
create function pg_temp.expect(l text, q text, want bigint) returns void language plpgsql as $$
declare got bigint; begin execute q into got; if got is distinct from want then raise exception '% : got %, want %',l,got,want; end if; raise notice 'ok: %',l; end $$;
create function pg_temp.deny(l text, q text) returns void language plpgsql as $$
begin begin execute q; exception when others then raise notice 'ok: % (%)',l,sqlerrm; return; end; raise exception '% : was allowed',l; end $$;
\set s1 '''00000000-0000-0000-0000-0000000000b1'''
\set s2 '''00000000-0000-0000-0000-0000000000b2'''
\set c1 '''00000000-0000-0000-0000-0000000000c1'''
select (now() at time zone 'Asia/Ho_Chi_Minh')::date as today \gset
insert into auth.users(id,email,raw_user_meta_data) values('00000000-0000-0000-0000-0000000000b3','s3@test.invalid','{"full_name":"S3"}');
update profiles set class_id=:c1 where email='s3@test.invalid';
insert into study_days(student_id,day) values(:s1,:'today'),(:s2,:'today');
insert into student_streaks values(:s1,14,:'today'::date-13,:'today'),('00000000-0000-0000-0000-0000000000b3',9,:'today'::date-20,:'today'::date-5);
insert into coin_entries(student_id,class_id,reason,source_key,base_amount,multiplier,earned_on) values(:s1,:c1,'submission','exercise:a',20,2,:'today'),(:s1,:c1,'submission','exercise:old',20,8,:'today'::date-60);
insert into coin_entries(student_id,reason,source_key,base_amount,bonus,earned_on) values(:s1,'milestone','milestone:14:x',0,100,:'today');
select pg_temp.expect('amount = base x multiplier + bonus','select sum(amount) from coin_entries',300);
select pg_temp.deny('same exercise paid twice',$$insert into coin_entries(student_id,class_id,reason,source_key,base_amount,earned_on) select student_id,class_id,reason,source_key,10,earned_on from coin_entries where source_key='exercise:a'$$);
select pg_temp.deny('same day twice',$$insert into study_days(student_id,day) select student_id,day from study_days$$);
select pg_temp.login('b1');
select pg_temp.expect('student sees own days only','select count(*) from study_days',1);
select pg_temp.expect('own balance',$$select coin_balance('00000000-0000-0000-0000-0000000000b1')$$,300);
select pg_temp.expect('board has the whole class',$$select count(*) from class_leaderboard('00000000-0000-0000-0000-0000000000c1','week')$$,2);
select pg_temp.expect('board uses base coins of the period',$$select coins from class_leaderboard('00000000-0000-0000-0000-0000000000c1','week') where rank=1$$,20);
select pg_temp.expect('broken streak shows 0',$$select streak_days from class_leaderboard('00000000-0000-0000-0000-0000000000c1','month') where full_name='S3'$$,0);
select pg_temp.deny('board of another class',$$select * from class_leaderboard('00000000-0000-0000-0000-0000000000c2','week')$$);
select pg_temp.deny('bad period',$$select * from class_leaderboard('00000000-0000-0000-0000-0000000000c1','year')$$);
select pg_temp.deny('student gives self coins',$$insert into coin_entries(student_id,reason,source_key,base_amount,bonus,earned_on) values('00000000-0000-0000-0000-0000000000b1','milestone','x',0,999,current_date)$$);
select pg_temp.deny('student edits streak','update student_streaks set days=999');
reset role; select pg_temp.login('b3');
select pg_temp.expect('classmate balance hidden',$$select coin_balance('00000000-0000-0000-0000-0000000000b1')$$,0);
select pg_temp.expect('classmate coins hidden','select count(*) from coin_entries',0);
reset role; select pg_temp.login('a1');
select pg_temp.expect('teacher sees own students','select count(*) from coin_entries',3);
select pg_temp.expect('teacher reads the board',$$select count(*) from class_leaderboard('00000000-0000-0000-0000-0000000000c1','week')$$,2);
reset role; select pg_temp.login('a2');
select pg_temp.expect('other teacher sees nothing','select count(*) from coin_entries',0);
reset role;
insert into student_devices(student_id,class_id,auth_session_id,revoked_at) values(:s1,:c1,'00000000-0000-0000-0000-0000000000e9',now());
select pg_temp.login('b1','00000000-0000-0000-0000-0000000000e9');
select pg_temp.expect('removed device sees nothing','select count(*) from coin_entries',0);
select pg_temp.deny('removed device board',$$select * from class_leaderboard('00000000-0000-0000-0000-0000000000c1','week')$$);
