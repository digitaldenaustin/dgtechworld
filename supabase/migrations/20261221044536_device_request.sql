-- Phase 8/9: public device requests (idempotent, matches existing device_requests schema)
create table if not exists public.device_requests (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null,
  contact text,
  wanted text not null,
  category text,
  max_price_cents integer,
  consent boolean not null default false,
  notify_restock boolean not null default false,
  notify_price_drop boolean not null default false,
  status text not null default 'open',
  notes text,
  created_at timestamptz not null default now()
);
alter table public.device_requests add column if not exists condition text;
alter table public.device_requests enable row level security;

create or replace function public.request_device(
  p_name text, p_contact text, p_device text,
  p_category text default null, p_budget_cents integer default null,
  p_condition text default null, p_notes text default null
) returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if length(trim(coalesce(p_name,''))) < 1 or length(trim(coalesce(p_contact,''))) < 3 or length(trim(coalesce(p_device,''))) < 2 then
    raise exception 'name, contact and device are required';
  end if;
  if p_budget_cents is not null and (p_budget_cents < 0 or p_budget_cents > 100000000) then
    raise exception 'invalid budget';
  end if;
  insert into public.device_requests(customer_name, contact, wanted, category, max_price_cents, condition, notes, consent, notify_restock)
  values (left(trim(p_name),120), left(trim(p_contact),160), left(trim(p_device),200),
          nullif(left(trim(coalesce(p_category,'')),80),''), p_budget_cents,
          nullif(left(trim(coalesce(p_condition,'')),40),''), nullif(left(trim(coalesce(p_notes,'')),1000),''), true, true)
  returning id into v_id;
  return v_id;
end $$;
revoke all on function public.request_device(text,text,text,text,integer,text,text) from public;
grant execute on function public.request_device(text,text,text,text,integer,text,text) to anon, authenticated;

create or replace function public.notify_device_request() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if to_regclass('public.admin_notifications') is not null then
    begin
      insert into public.admin_notifications(type, title, body, href)
      values ('device_request', 'New device request', new.wanted || ' requested by ' || new.customer_name, '/admin/requests');
    exception when others then null;
    end;
  end if;
  return new;
end $$;
drop trigger if exists device_requests_notify on public.device_requests;
create trigger device_requests_notify after insert on public.device_requests
for each row execute function public.notify_device_request();
