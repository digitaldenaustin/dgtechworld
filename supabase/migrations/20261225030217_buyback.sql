-- Price book is empty by design. No sample offers in customer data.
create table public.buyback_rules(
 id uuid primary key default gen_random_uuid(),
 kind text not null check(kind in ('Phone','Tablet','Laptop','Gaming console','Camera','Watch / wearable','VR headset','Drone','Audio','Other')),
 model text not null check(length(trim(model)) between 2 and 95),
 variant text not null default '' check(length(variant)<=60),
 resale integer not null check(resale between 1 and 10000000),
 goal integer not null check(goal between 0 and 10000000),
 risk integer not null check(risk between 0 and 10000000),
 offer integer not null check(offer>=1000 and offer<resale-goal-risk),
 fair integer not null check(fair between 0 and 10000000),
 battery integer not null check(battery between 0 and 10000000),
 missing integer not null check(missing between 0 and 10000000),
 active boolean not null default false,
 reviewed timestamptz not null default now()
);
create unique index buyback_model_variant on public.buyback_rules(lower(trim(model)),lower(trim(variant)));
alter table public.buyback_rules enable row level security;
revoke all on public.buyback_rules from public,anon,authenticated;
grant select,insert,update on public.buyback_rules to authenticated;
create policy owner_pricing on public.buyback_rules for all to authenticated using(public.is_admin()) with check(public.is_admin());

create function public.buying_now() returns table(id uuid,kind text,model text,variant text)
language sql stable security definer set search_path='' as $$
 select id,kind,model,variant from public.buyback_rules where active and reviewed between now()-interval '14 days' and now() order by model,variant
$$;
create function public.cash_range(rule_id uuid,grade text,weak boolean,incomplete boolean)
returns table(low integer,high integer)
language sql stable security definer set search_path='' as $$
 with priced as (select (offer-case when grade='Fair' then fair else 0 end
 -case when weak then battery else 0 end-case when incomplete then missing else 0 end)/500*500 as top
 from public.buyback_rules where id=rule_id and active and reviewed between now()-interval '14 days' and now()
 and grade in ('Excellent','Good','Fair') and weak is not null and incomplete is not null)
 select top*9/5000*500,top from priced where top>=1000
$$;
revoke all on function public.cash_range(uuid,text,boolean,boolean),public.buying_now() from public;
grant execute on function public.cash_range(uuid,text,boolean,boolean),public.buying_now() to anon,authenticated;

alter table public.sell_submissions
 add column buyback_id uuid references public.buyback_rules(id),
 add column weak_battery boolean,
 add column missing_parts boolean,
 add column estimate_low integer,
 add column estimate_high integer,
 add column referral_tag text check(referral_tag ~ '^[A-Za-z0-9_-]{1,32}$');
create function public.stamp_buyback() returns trigger language plpgsql security definer set search_path='' as $$
declare quote record;
begin
 new.estimate_low:=null; new.estimate_high:=null;
 if new.buyback_id is not null then
  select q.* into quote from public.buying_now() b cross join lateral public.cash_range(b.id,new.condition,new.weak_battery,new.missing_parts) q
  where b.id=new.buyback_id and b.model=new.model and b.kind=new.device_type and b.variant=coalesce(new.storage,'')
  and nullif(trim(new.defects),'') is null and (b.kind<>'Phone' or new.carrier='Unlocked');
  if found then
    new.estimate_low:=quote.low; new.estimate_high:=quote.high;
    new.details:=left('[Estimate $'||quote.low/100||'–$'||quote.high/100||'] '||coalesce(new.details,''),1900);
  else new.buyback_id:=null; end if;
 end if;
 return new;
end $$;
revoke all on function public.stamp_buyback() from public,anon,authenticated;
create trigger stamp_buyback before insert on public.sell_submissions for each row execute function public.stamp_buyback();

create table public.buyback_offers(
 id uuid primary key default gen_random_uuid(),
 lead uuid not null references public.sell_submissions(id) on delete cascade,
 amount integer not null check(amount between 1 and 10000000),
 note text not null default '' check(length(note)<=300),
 created_at timestamptz not null default now()
);
alter table public.buyback_offers enable row level security;
revoke all on public.buyback_offers from public,anon,authenticated;
grant select,insert on public.buyback_offers to authenticated;
create policy owner_offers on public.buyback_offers for all to authenticated using(public.is_admin()) with check(public.is_admin());
notify pgrst,'reload schema';
