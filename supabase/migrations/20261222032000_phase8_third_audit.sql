-- Phase 8 third audit (preview/dev only; do not apply to production without owner approval).
-- Fixes policy/RPC variants that bypassed explicit contact consent:
--  * clean_rebuild left *_public_insert policies beside the consent policies;
--    permissive RLS policies are OR-ed, so consent was optional in practice.
--  * request_device's 7-arg overload (no consent) survived CREATE OR REPLACE
--    of the 8-arg version, and PUBLIC execute was never revoked.
begin;

-- 1) Drop every legacy public-insert variant, then recreate one consent policy each.
drop policy if exists sell_submissions_public_insert on public.sell_submissions;
drop policy if exists pickup_requests_public_insert on public.pickup_requests;
drop policy if exists sell_insert on public.sell_submissions;
drop policy if exists pickup_insert on public.pickup_requests;

create policy sell_insert on public.sell_submissions
  for insert to anon, authenticated
  with check (
    contact_consent = true
    and status = 'new'
    and length(coalesce(customer_name,'')) between 1 and 120
    and length(coalesce(customer_email,'')) <= 254
    and length(coalesce(customer_phone,'')) <= 40
    and (length(coalesce(customer_email,'')) > 3 or length(coalesce(customer_phone,'')) >= 7)
    and length(coalesce(device_type,'')) between 1 and 120
    and length(coalesce(details,'')) <= 2000 and length(coalesce(condition_text,'')) <= 500
  );

create policy pickup_insert on public.pickup_requests
  for insert to anon, authenticated
  with check (
    contact_consent = true
    and status = 'new'
    and length(coalesce(customer_name,'')) between 1 and 120
    and length(coalesce(customer_email,'')) <= 254
    and length(coalesce(customer_phone,'')) <= 40
    and (length(coalesce(customer_email,'')) > 3 or length(coalesce(customer_phone,'')) >= 7)
    and length(coalesce(preferred_time,'')) <= 200
    and length(coalesce(message,'')) <= 2000
  );

-- 2) Consent is also a data invariant for new rows (NOT VALID: legacy rows untouched).
do $$ begin
  if not exists (select 1 from pg_constraint where conname='sell_submissions_consent_required') then
    alter table public.sell_submissions add constraint sell_submissions_consent_required check (contact_consent = true) not valid;
  end if;
  if not exists (select 1 from pg_constraint where conname='pickup_requests_consent_required') then
    alter table public.pickup_requests add constraint pickup_requests_consent_required check (contact_consent = true) not valid;
  end if;
  if not exists (select 1 from pg_constraint where conname='device_requests_consent_required') then
    alter table public.device_requests add constraint device_requests_consent_required check (consent = true) not valid;
  end if;
end $$;

-- 3) Remove the no-consent RPC overload; lock down execute grants on the consent one.
drop function if exists public.request_device(text,text,text,text,integer,text,text);
revoke execute on function public.request_device(text,text,text,text,integer,text,text,boolean) from public;
grant execute on function public.request_device(text,text,text,text,integer,text,text,boolean) to anon, authenticated;

commit;
