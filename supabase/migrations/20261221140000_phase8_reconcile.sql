-- Phase 8 audit reconciliation (preview-first, idempotent). Actual tables: device_requests, sell_submissions, pickup_requests, listings.
-- 7-param dev RPC kept for history but revoked; form now uses 8-param with explicit consent. Codex 6-param kept as compatible overload.
create or replace function public.request_device(p_name text,p_contact text,p_device text,p_category text,p_budget_cents int,p_min_condition text,p_notes text,p_consent boolean) returns uuid language plpgsql security definer set search_path=public as $$ declare v_id uuid; begin if p_consent is not true then raise exception consent required; end if; if not (p_contact ~ ^[^@\s]+@[^@\s]+\.[^@\s]+$ or length(regexp_replace(p_contact,\D,,g))>=10) then raise exception phone or email required; end if; insert into public.device_requests(customer_name,contact,wanted,category,max_price_cents,condition,notes,consent,notify_restock) values(p_name,p_contact,p_device,p_category,p_budget_cents,p_min_condition,p_notes,true,true) returning id into v_id; return v_id; end $$;
create or replace function public.request_device(p_model text,p_budget_cents int,p_email text,p_first_name text,p_area text,p_consented boolean) returns uuid language plpgsql security definer set search_path=public as $$ declare v_id uuid; begin if p_consented is not true then raise exception consent required; end if; insert into public.device_requests(customer_name,contact,wanted,max_price_cents,notes,consent,notify_restock) values(p_first_name,p_email,p_model,p_budget_cents,p_area,true,true) returning id into v_id; return v_id; end $$;
revoke execute on function public.request_device(text,text,text,text,int,text,text) from anon,authenticated;
grant execute on function public.request_device(text,text,text,text,int,text,text,boolean) to anon,authenticated;
grant execute on function public.request_device(text,int,text,text,text,boolean) to anon,authenticated;
alter table public.sell_submissions add column if not exists contact_consent boolean not null default false;
alter table public.pickup_requests add column if not exists contact_consent boolean not null default false;
alter table public.sell_submissions alter column customer_email drop not null;
alter table public.pickup_requests alter column customer_email drop not null;
drop policy if exists sell_insert on public.sell_submissions;
create policy sell_insert on public.sell_submissions for insert to anon,authenticated with check (contact_consent=true and (length(coalesce(customer_email,))>3 or length(regexp_replace(coalesce(customer_phone,),\D,,g))>=10));
drop policy if exists pickup_insert on public.pickup_requests;
create policy pickup_insert on public.pickup_requests for insert to anon,authenticated with check (contact_consent=true and (length(coalesce(customer_email,))>3 or length(regexp_replace(coalesce(customer_phone,),\D,,g))>=10));
create index if not exists device_requests_status_created_idx on public.device_requests(status,created_at desc);
