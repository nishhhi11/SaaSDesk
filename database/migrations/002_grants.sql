-- ============================================================================
-- SaaSDesk Role Grants for Supabase PostgREST (anon, authenticated, service_role)
-- Note: RLS remains enabled on all tables to enforce per-role row access.
-- ============================================================================

grant usage on schema public to anon, authenticated, service_role;

grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant all on all functions in schema public to service_role;

grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant execute on function public.current_user_role() to authenticated;
grant execute on function public.current_user_customer_id() to authenticated;
