-- Business Record — service-role access and grant hardening
-- The admin server page uses the service-role client to read cross-tenant
-- records. Service role bypasses RLS, but still needs table privileges.

begin;

grant usage on schema public to service_role;

grant select, insert, update, delete
  on all tables in schema public
  to service_role;

grant usage, select
  on all sequences in schema public
  to service_role;

grant execute
  on all functions in schema public
  to service_role;

alter default privileges in schema public
  grant select, insert, update, delete on tables to service_role;

alter default privileges in schema public
  grant usage, select on sequences to service_role;

alter default privileges in schema public
  grant execute on functions to service_role;

-- Browsers should never hold TRUNCATE/REFERENCES/TRIGGER privileges.
revoke truncate, references, trigger
  on all tables in schema public
  from authenticated, anon;

commit;
