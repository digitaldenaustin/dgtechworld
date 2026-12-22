-- Task1 DB only. Applied 2026-12-21 to dev Supabase dgtechworld-db (bxjrsaeklxcxgetyyfdc) only; prod untouched, no UI changes.
-- Evidence: isolated transaction replica returned REPLICA_OK (device/sell/pickup synthetic = 1/1/1) then ROLLBACK.
-- Applied returned APPLIED_DEV_ONLY. Acceptance as anon returned ACCEPTANCE_OK with synthetic left 0/0/0 after cleanup.
-- Acceptance covered: 8-param request_device valid + stored condition_text/contact_consent/consent/status/budget/notes;
-- consent false/null, empty name, negative/huge budget rejected; 6- and 7-param compat overloads denied to anon;
-- direct anon device_requests insert/select denied; sell/pickup consent_insert valid, no-consent/bad-status/over-length denied.
begin;
alter table public.device_requests add column if not exists condition_text text, add column if not exists contact_consent boolean not null default false;
alter table public.sell_submissions add column if not exists condition_text text, add column if not exists contact_consent boolean not null default false;
alter table public.pickup_requests add column if not exists contact_consent boolean not null default false;
update public.sell_submissions set condition_text=condition where condition_text is null;
alter table public.sell_submissions alter column condition drop not null;
create or replace function public.sync_sell_condition() returns trigger language plpgsql set search_path='' as $$ begin new.condition:=coalesce(nullif(btrim(coalesce(new.condition,'')),''),new.condition_text); new.condition_text:=coalesce(nullif(btrim(coalesce(new.condition_text,'')),''),new.condition); return new; end $$;
drop trigger if exists sell_submissions_sync_condition on public.sell_submissions;
create trigger sell_submissions_sync_condition before insert or update of condition,condition_text on public.sell_submissions for each row execute function public.sync_sell_condition();
alter table public.device_requests enable row level security;
alter table public.sell_submissions enable row level security;
alter table public.pickup_requests enable row level security;
create or replace function public.request_device(p_name text,p_contact text,p_device text,p_category text,p_budget_cents integer,p_condition text,p_notes text,p_consent boolean) returns void language plpgsql security definer set search_path='' as $$
begin
 if p_consent is not true then raise exception 'contact consent required' using errcode='22023'; end if;
 if length(btrim(coalesce(p_name,''))) not between 1 and 120 then raise exception 'invalid name' using errcode='22023'; end if;
 if length(btrim(coalesce(p_contact,''))) not between 3 and 200 then raise exception 'invalid contact' using errcode='22023'; end if;
 if length(btrim(coalesce(p_device,''))) not between 1 and 200 then raise exception 'invalid device' using errcode='22023'; end if;
 if length(coalesce(p_category,''))>80 or length(coalesce(p_condition,''))>500 or length(coalesce(p_notes,''))>2000 then raise exception 'field too long' using errcode='22023'; end if;
 if p_budget_cents is not null and (p_budget_cents<0 or p_budget_cents>10000000) then raise exception 'invalid budget' using errcode='22023'; end if;
 insert into public.device_requests(customer_name,contact,wanted,category,max_price_cents,consent,contact_consent,condition_text,notes,notify_restock,notify_price_drop,status) values(btrim(p_name),btrim(p_contact),btrim(p_device),nullif(btrim(coalesce(p_category,'')),''),p_budget_cents,true,true,nullif(btrim(coalesce(p_condition,'')),''),nullif(btrim(coalesce(p_notes,'')),''),true,true,'open');
end $$;
create or replace function public.request_device(p_name text,p_contact text,p_device text,p_category text,p_budget_cents integer,p_condition text,p_consent boolean) returns void language plpgsql security definer set search_path='' as $$ begin perform public.request_device(p_name,p_contact,p_device,p_category,p_budget_cents,p_condition,null,p_consent); end $$;
revoke all on function public.request_device(text,text,text,text,integer,text,text,boolean) from public;
grant execute on function public.request_device(text,text,text,text,integer,text,text,boolean) to anon,authenticated,service_role;
revoke all on function public.request_device(text,text,text,text,integer,text,boolean) from public,anon,authenticated;
grant execute on function public.request_device(text,text,text,text,integer,text,boolean) to service_role;
revoke all on function public.request_device(text,integer,text,text,text,boolean) from public,anon,authenticated;
grant execute on function public.request_device(text,integer,text,text,text,boolean) to service_role;
drop policy if exists sell_submissions_public_insert on public.sell_submissions;
drop policy if exists sell_submissions_consent_insert on public.sell_submissions;
create policy sell_submissions_consent_insert on public.sell_submissions for insert to anon,authenticated with check (contact_consent=true and status='new' and length(btrim(customer_name)) between 1 and 120 and (customer_email is null or length(customer_email)<=200) and (customer_phone is null or length(customer_phone)<=40) and length(btrim(coalesce(device_type,''))) between 1 and 80 and (brand is null or length(brand)<=80) and (model is null or length(model)<=120) and (condition_text is null or length(condition_text)<=500) and (details is null or length(details)<=2000));
drop policy if exists pickup_requests_public_insert on public.pickup_requests;
drop policy if exists pickup_requests_consent_insert on public.pickup_requests;
create policy pickup_requests_consent_insert on public.pickup_requests for insert to anon,authenticated with check (contact_consent=true and status='new' and length(btrim(customer_name)) between 1 and 120 and (customer_email is null or length(customer_email)<=200) and (customer_phone is null or length(customer_phone)<=40) and (preferred_time is null or length(preferred_time)<=120) and (message is null or length(message)<=2000));
commit;
notify pgrst,'reload schema';
