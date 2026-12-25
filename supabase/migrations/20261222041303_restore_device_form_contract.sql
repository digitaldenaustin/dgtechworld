-- Restore the named contract used by DeviceRequestForm. The unique index
-- device_requests_open_contact_wanted_uidx handles concurrent submissions.
drop function if exists public.request_device(text,text,text,text,text,text,text,boolean);
drop policy if exists sell_insert on public.sell_submissions;
drop policy if exists pickup_insert on public.pickup_requests;
create index if not exists device_requests_status_created_idx
  on public.device_requests(status, created_at desc);

create or replace function public.request_device(
  p_name text, p_contact text, p_device text, p_category text,
  p_budget_cents integer, p_condition text, p_notes text, p_consent boolean
) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  request_id uuid;
begin
  if p_consent is not true then
    raise exception 'Contact consent required' using errcode='23514';
  end if;
  if length(btrim(coalesce(p_name,''))) not between 1 and 120
    or length(btrim(coalesce(p_device,''))) not between 1 and 200
    or length(btrim(coalesce(p_contact,''))) not between 3 and 200
    or length(p_category)>80 or length(p_condition)>500 or length(p_notes)>2000
    or p_budget_cents not between 1 and 10000000 then
    raise exception 'Invalid device request' using errcode='23514';
  end if;
  -- The table constraint validates the phone or email for all writers.
  insert into public.device_requests(
    customer_name, contact, wanted, category, max_price_cents, condition_text,
    notes, consent, contact_consent, notify_restock, status
  ) values (
    btrim(p_name), btrim(p_contact), btrim(p_device), nullif(btrim(p_category),''),
    p_budget_cents, nullif(btrim(p_condition),''), nullif(btrim(p_notes),''),
    true, true, true, 'open'
  ) returning id into request_id;
  return request_id;
exception when unique_violation then
  raise exception 'Duplicate request' using errcode='23505';
end;
$$;
revoke all on function public.request_device(text,text,text,text,integer,text,text,boolean) from public;
grant execute on function public.request_device(text,text,text,text,integer,text,text,boolean) to anon, authenticated;
notify pgrst, 'reload schema';
