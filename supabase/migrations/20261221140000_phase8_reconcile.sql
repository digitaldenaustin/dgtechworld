-- Phase 8 second-audit reconciliation (preview-first, idempotent).
-- Fixes invalid unquoted literals/regexes and the p_condition parameter name
-- so the RPC matches DeviceRequestForm. Phone OR email is accepted.
create or replace function public.request_device(
  p_name text, p_contact text, p_device text, p_category text default null,
  p_budget_cents integer default null, p_condition text default null,
  p_notes text default null, p_consent boolean default false
) returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if p_consent is not true then raise exception 'consent required'; end if;
  if length(trim(coalesce(p_name, ''))) < 1 or length(trim(coalesce(p_device, ''))) < 2 then
    raise exception 'name and device are required';
  end if;
  if not (trim(coalesce(p_contact, '')) ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'
          or length(regexp_replace(coalesce(p_contact, ''), '\D', '', 'g')) >= 10) then
    raise exception 'phone or email required';
  end if;
  if p_budget_cents is not null and (p_budget_cents < 0 or p_budget_cents > 100000000) then
    raise exception 'invalid budget';
  end if;
  insert into public.device_requests(customer_name, contact, wanted, category, max_price_cents, condition, notes, consent, notify_restock)
  values (left(trim(p_name), 120), left(trim(p_contact), 160), left(trim(p_device), 200),
          nullif(left(trim(coalesce(p_category, '')), 80), ''), p_budget_cents,
          nullif(left(trim(coalesce(p_condition, '')), 40), ''),
          nullif(left(trim(coalesce(p_notes, '')), 1000), ''), true, true)
  returning id into v_id;
  return v_id;
end $$;
revoke execute on function public.request_device(text, text, text, text, integer, text, text) from anon, authenticated;
grant execute on function public.request_device(text, text, text, text, integer, text, text, boolean) to anon, authenticated;
alter table public.sell_submissions add column if not exists contact_consent boolean not null default false;
alter table public.pickup_requests add column if not exists contact_consent boolean not null default false;
alter table public.sell_submissions alter column customer_email drop not null;
alter table public.pickup_requests alter column customer_email drop not null;
drop policy if exists sell_insert on public.sell_submissions;
create policy sell_insert on public.sell_submissions for insert to anon, authenticated
  with check (contact_consent = true and (
    trim(coalesce(customer_email, '')) ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'
    or length(regexp_replace(coalesce(customer_phone, ''), '\D', '', 'g')) >= 10));
drop policy if exists pickup_insert on public.pickup_requests;
create policy pickup_insert on public.pickup_requests for insert to anon, authenticated
  with check (contact_consent = true and (
    trim(coalesce(customer_email, '')) ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'
    or length(regexp_replace(coalesce(customer_phone, ''), '\D', '', 'g')) >= 10));
create index if not exists device_requests_status_created_idx on public.device_requests(status, created_at desc);
