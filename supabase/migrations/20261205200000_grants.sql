-- Supabase no longer grants Data API access to new tables automatically
-- (new projects since 2026-05-30, all projects since 2026-10-30).
-- Signed-in users reach their own rows through these grants; RLS policies still limit rows to the owner.
-- Safe to run more than once.

grant select, insert, update, delete on public.profiles to authenticated, service_role;
grant select, insert, update, delete on public.mock_tests to authenticated, service_role;
grant select, insert, update, delete on public.answers to authenticated, service_role;
grant select, insert, update, delete on public.evaluations to authenticated, service_role;

do $$
begin
  if to_regclass('public.learning_items') is not null then
    execute 'grant select, insert, update, delete on public.learning_items to authenticated, service_role';
  end if;
end $$;
