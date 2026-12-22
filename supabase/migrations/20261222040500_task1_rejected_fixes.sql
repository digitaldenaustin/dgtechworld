-- Task1 rejected fixes (dev bxjrsaeklxcxgetyyfdc only; production untouched)
-- Corrective after 20261221214700 and 20261222032000_phase8_third_audit.
-- Replay/rerun safe; later consent/admin policies preserved.
alter table public.device_requests add column if not exists condition_text text;
alter table public.device_requests add column if not exists contact_consent boolean not null default false;
alter table public.pickup_requests alter column customer_email drop not null;
alter table public.sell_submissions alter column customer_email drop not null;
alter table public.pickup_requests drop constraint if exists pickup_requests_contact_valid;
alter table public.pickup_requests add constraint pickup_requests_contact_valid check ((nullif(btrim(customer_email),'') is not null or nullif(btrim(customer_phone),'') is not null) and (nullif(btrim(customer_email),'') is null or btrim(customer_email) ~ '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$') and (nullif(btrim(customer_phone),'') is null or (btrim(customer_phone) ~ '^\+?[0-9\s().-]+$' and length(regexp_replace(customer_phone,'\D','','g')) between 7 and 15)));
alter table public.sell_submissions drop constraint if exists sell_submissions_contact_valid;
alter table public.sell_submissions add constraint sell_submissions_contact_valid check ((nullif(btrim(customer_email),'') is not null or nullif(btrim(customer_phone),'') is not null) and (nullif(btrim(customer_email),'') is null or btrim(customer_email) ~ '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$') and (nullif(btrim(customer_phone),'') is null or (btrim(customer_phone) ~ '^\+?[0-9\s().-]+$' and length(regexp_replace(customer_phone,'\D','','g')) between 7 and 15)));
alter table public.device_requests alter column contact set not null;
alter table public.device_requests drop constraint if exists device_requests_contact_valid;
alter table public.device_requests add constraint device_requests_contact_valid check (btrim(contact) ~ '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$' or (btrim(contact) ~ '^\+?[0-9\s().-]+$' and length(regexp_replace(contact,'\D','','g')) between 7 and 15));
create unique index if not exists device_requests_open_contact_wanted_uidx on public.device_requests ((case when btrim(contact) ~ '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$' then lower(btrim(contact)) else regexp_replace(contact,'\D','','g') end), lower(btrim(wanted))) where status='open';
-- Drop all overloads first: CREATE OR REPLACE changing void->uuid fails replay with 42P13.
do $$ declare r record; begin for r in select pg_get_function_identity_arguments(oid) args from pg_proc where pronamespace='public'::regnamespace and proname='request_device' loop execute 'drop function public.request_device('||r.args||')'; end loop; end $$;
create function public.request_device(p_model text,p_budget text,p_contact text,p_name text,p_area text,p_condition text,p_notes text,p_contact_consent boolean) returns uuid language plpgsql security definer set search_path=public as $$
declare v_id uuid; v_contact text:=btrim(coalesce(p_contact,'')); v_wanted text:=btrim(coalesce(p_model,'')); v_norm text; v_budget text:=regexp_replace(coalesce(p_budget,''),'[^0-9.]','','g'); v_cents integer;
begin
 if not coalesce(p_contact_consent,false) then raise exception 'Contact consent is required.' using errcode='23514'; end if;
 if v_wanted='' then raise exception 'Requested device is required.' using errcode='23514'; end if;
 if not (v_contact ~ '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$' or (v_contact ~ '^\+?[0-9\s().-]+$' and length(regexp_replace(v_contact,'\D','','g')) between 7 and 15)) then raise exception 'Enter a valid email address or phone number (7-15 digits).' using errcode='23514'; end if;
 if v_budget<>'' then begin v_cents:=round(v_budget::numeric*100)::integer; exception when others then raise exception 'Enter a valid budget.' using errcode='23514'; end; end if;
 v_norm:=case when v_contact ~ '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$' then lower(v_contact) else regexp_replace(v_contact,'\D','','g') end;
 if exists(select 1 from public.device_requests where status='open' and lower(btrim(wanted))=lower(v_wanted) and (case when btrim(contact) ~ '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$' then lower(btrim(contact)) else regexp_replace(contact,'\D','','g') end)=v_norm) then raise exception 'An open request for this device already exists for this contact.' using errcode='23505'; end if;
 begin
  -- No budget/area columns exist: budget->max_price_cents, area preserved in notes.
  insert into public.device_requests(wanted,max_price_cents,contact,customer_name,condition_text,notes,consent,contact_consent,status) values(v_wanted,v_cents,v_contact,nullif(btrim(coalesce(p_name,'')),''),nullif(btrim(coalesce(p_condition,'')),''),nullif(btrim(coalesce(nullif(btrim(coalesce(p_area,'')),''),'')||case when nullif(btrim(coalesce(p_area,'')),'') is not null and nullif(btrim(coalesce(p_notes,'')),'') is not null then ' | ' else '' end||coalesce(nullif(btrim(coalesce(p_notes,'')),''),'')),''),true,true,'open') returning id into v_id;
 exception when unique_violation then raise exception 'An open request for this device already exists for this contact.' using errcode='23505';
 end;
 return v_id;
end; $$;
revoke all on function public.request_device(text,text,text,text,text,text,text,boolean) from public;
grant execute on function public.request_device(text,text,text,text,text,text,text,boolean) to anon, authenticated;
