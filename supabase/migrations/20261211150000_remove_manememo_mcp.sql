-- Before applying in Supabase, disable the Custom Access Token Hook if it points
-- to public.manememo_mcp_token_hook, and delete the OAuth client created for ChatGPT.
begin;

drop function if exists public.manememo_mcp_token_hook(jsonb);
drop table if exists manememo_private.mcp_settings;
drop schema if exists manememo_private;

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'categories', 'transactions', 'budgets', 'monthly_total_budgets',
    'weekly_budget_periods', 'weekly_total_budgets', 'goals',
    'analysis_results', 'analysis_advices'
  ] loop
    if to_regclass(format('public.%I', table_name)) is not null then
      execute format('drop policy if exists manememo_mcp_read on public.%I', table_name);
      if exists (select 1 from pg_roles where rolname = 'manememo_mcp_reader') then
        execute format('revoke select on table public.%I from manememo_mcp_reader', table_name);
      end if;
    end if;
  end loop;

  if exists (select 1 from pg_roles where rolname = 'manememo_mcp_reader') then
    revoke usage on schema public from manememo_mcp_reader;
    revoke manememo_mcp_reader from authenticator;
    drop role manememo_mcp_reader;
  end if;
end
$$;

notify pgrst, 'reload schema';
commit;
