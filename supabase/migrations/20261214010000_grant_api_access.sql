-- Newer Supabase projects no longer grant the API roles access to tables
-- created in SQL, so signed-in users could not read even their own profile.
-- Grant table access explicitly; row-level security (enabled on every table
-- in the previous migration) still decides which rows each user can see.
grant usage on schema public to anon, authenticated, service_role;

grant select, insert, update, delete on all tables in schema public to authenticated, service_role;
grant usage, select on all sequences in schema public to authenticated, service_role;
grant execute on all functions in schema public to authenticated, service_role;

-- Keep future tables consistent.
alter default privileges in schema public
  grant select, insert, update, delete on tables to authenticated, service_role;
alter default privileges in schema public
  grant execute on functions to authenticated, service_role;
