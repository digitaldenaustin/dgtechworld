-- Private link on the purchase only. Do not publish seller IDs or images.
begin;
alter table public.purchases add column if not exists submission_id uuid references public.sell_submissions(id) on delete set null;
create unique index if not exists purchases_submission_once on public.purchases(submission_id) where submission_id is not null;
create or replace function public.receive_device(submission uuid, device_title text, department text, paid integer, listed integer)
returns uuid language plpgsql security invoker set search_path='' as $$
declare
  item uuid;
  state text;
  day_local date := (now() at time zone 'America/Chicago')::date;
begin
  if public.is_admin() is not true then raise exception 'Administrator required'; end if;
  select status into strict state from public.sell_submissions where id=submission for update;
  if state in ('completed','closed','cancelled','declined','no_show') or
    coalesce(paid,0)<=0 or listed<=0 or coalesce(length(trim(device_title)),0) not between 2 and 140 or
    coalesce(length(trim(department)),0) not between 1 and 50 then
    raise exception 'Refresh status or check purchase details';
  end if;
  insert into public.products(slug,title,short_title,category,status,is_published,source,
    purchase_date,cost_cents,cost_verified,availability_verified,price_cents)
  values(coalesce(nullif(trim(both '-' from regexp_replace(lower(trim(device_title)),'[^a-z0-9]+','-','g')),''),'device')||'-'||gen_random_uuid()::text,
    trim(device_title),trim(device_title),department,'testing',false,'Website',day_local,paid,true,false,listed)
    returning id into item;
  insert into public.purchases(product_id,product_title,total_cost_cents,source,submission_id)
    values(item,trim(device_title),paid,'Website',submission);
  update public.sell_submissions set status='completed' where id=submission;
  return item;
end $$;
revoke all on function public.receive_device(uuid,text,text,integer,integer) from public,anon;
grant execute on function public.receive_device(uuid,text,text,integer,integer) to authenticated;
commit;
