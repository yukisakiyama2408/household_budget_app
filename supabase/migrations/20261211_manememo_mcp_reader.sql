-- Dedicated database privileges for ChatGPT's read-only OAuth tokens.
do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'manememo_mcp_reader') then
    create role manememo_mcp_reader nologin noinherit;
  end if;
end
$$;

grant manememo_mcp_reader to authenticator;
grant usage on schema public to manememo_mcp_reader;

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'categories', 'transactions', 'budgets', 'monthly_total_budgets',
    'weekly_budget_periods', 'weekly_total_budgets', 'goals',
    'analysis_results', 'analysis_advices'
  ] loop
    execute format('grant select on table public.%I to manememo_mcp_reader', table_name);
    execute format('drop policy if exists manememo_mcp_read on public.%I', table_name);
    execute format(
      'create policy manememo_mcp_read on public.%I for select to manememo_mcp_reader using (true)',
      table_name
    );
  end loop;
end
$$;

create schema if not exists manememo_private;

create table if not exists manememo_private.mcp_settings (
  singleton boolean primary key default true check (singleton),
  oauth_client_id uuid not null,
  owner_id uuid not null references auth.users (id) on delete cascade,
  resource_url text not null check (resource_url ~ '^https://[^/?#]+/api/mcp$')
);

grant usage on schema manememo_private to supabase_auth_admin;
grant select on manememo_private.mcp_settings to supabase_auth_admin;

create or replace function public.manememo_mcp_token_hook(event jsonb)
returns jsonb
language plpgsql
stable
set search_path = ''
as $$
declare
  claims jsonb := event -> 'claims';
  oauth_client_id text := coalesce(claims ->> 'client_id', event ->> 'client_id');
  configuration manememo_private.mcp_settings%rowtype;
begin
  if oauth_client_id is null and coalesce(event ->> 'authentication_method', '') <> 'oauth_provider/authorization_code' then
    return event;
  end if;

  select * into configuration from manememo_private.mcp_settings where singleton;
  if oauth_client_id is distinct from configuration.oauth_client_id::text
    or event ->> 'user_id' is distinct from configuration.owner_id::text
    or configuration.resource_url is null
    or claims ->> 'is_anonymous' is distinct from 'false' then
    return jsonb_build_object('error', jsonb_build_object('http_code', 403, 'message', 'OAuth client or user not allowed'));
  end if;

  claims := claims || jsonb_build_object(
    'client_id', oauth_client_id,
    'aud', configuration.resource_url,
    'role', 'manememo_mcp_reader'
  );
  return jsonb_build_object('claims', claims);
end
$$;

revoke all on function public.manememo_mcp_token_hook(jsonb) from public, anon, authenticated, manememo_mcp_reader;
grant execute on function public.manememo_mcp_token_hook(jsonb) to supabase_auth_admin;
notify pgrst, 'reload schema';
