begin;
-- No direct public table access. Keep intake separate from the admin write policy.
revoke all on public.device_requests from anon;
create index if not exists device_request_recent on public.device_requests(created_at);
create or replace function public.request_device(
  model text, budget integer, email text, first_name text, area text, consented boolean
) returns void language plpgsql security definer set search_path = '' as $$
declare
  addr text := lower(trim(email));
  item text := trim(model);
begin
  if consented is not true or budget is null or budget not between 1 and 10000000
    or coalesce(length(item),0) not between 2 and 96
    or coalesce(length(trim(first_name)),0) not between 1 and 60
    or addr is null or length(addr)>254 or addr !~ '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$'
    or area is null or area !~ '^[0-9]{5}$'
    or item ~ '[[:cntrl:]]' or first_name ~ '[[:cntrl:]]'
    then raise exception 'Invalid request'; end if;
  -- Serialize the small intake window. Never disclose whether a contact already exists.
  perform pg_advisory_xact_lock(672154182);
  if (select count(*) from public.device_requests where created_at > now()-interval '1 hour'
      and notes like 'Website ZIP %') >= 100 then raise exception 'Intake busy'; end if;
  if exists(select 1 from public.device_requests where lower(contact)=addr
      and lower(wanted)=lower(item) and max_price_cents=budget and status='open'
      and created_at > now()-interval '24 hours') then return; end if;
  if (select count(*) from public.device_requests where lower(contact)=addr
      and created_at > now()-interval '1 hour') >= 5 then return; end if;
  insert into public.device_requests(customer_name,contact,wanted,max_price_cents,consent,notify_restock,notes)
    values(trim(first_name),addr,item,budget,true,true,'Website ZIP '||area||' · email about this request only');
end $$;
revoke all on function public.request_device(text,integer,text,text,text,boolean) from public;
grant execute on function public.request_device(text,integer,text,text,text,boolean) to anon, authenticated;
commit;
