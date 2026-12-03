-- TEACHER LAB — explicit API privileges.
-- Newer Supabase projects may not expose new tables to the Data API automatically.
-- service_role is used only by the Next.js server; authenticated is still limited by RLS.
grant usage on schema public to anon, authenticated, service_role;
grant all privileges on all tables in schema public to service_role;
grant all privileges on all sequences in schema public to service_role;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant execute on all functions in schema public to authenticated, service_role;
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;
notify pgrst, 'reload schema';
select 'TEACHER LAB: рұқсаттар берілді' as result;
