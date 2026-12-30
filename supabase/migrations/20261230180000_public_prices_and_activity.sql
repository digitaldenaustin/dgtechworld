-- Public buying ranges, stricter estimate rule, and website activity alerts.
-- Additive except trade_estimate, which no longer prices the "Fair" grade.

create or replace function public.trade_prices()
returns table(id uuid, category text, model text, low integer, high integer)
language sql stable security definer set search_path to '' as $$
 select id,category,model,low_cents,high_cents from public.trade_catalog
 where enabled and low_cents is not null and high_cents is not null
 order by category,model
$$;
revoke all on function public.trade_prices() from public;
grant execute on function public.trade_prices() to anon, authenticated;

create or replace function public.trade_estimate(device uuid, answers jsonb)
returns table(low integer, high integer)
language sql stable security definer set search_path to '' as $$
 select low_cents,high_cents from public.trade_catalog t where id=device and enabled
 and low_cents is not null and high_cents is not null
 and answers->>'working'='yes' and answers->>'owned'='yes' and answers->>'damage'='no'
 and answers->>'grade' in ('Good','Excellent','Premium')
 and (kind<>'Phone' or (answers->>'back'='no' and answers->>'unlocked'='yes'))
 and (cardinality(sizes)=0 or answers->>'size'=any(sizes))
$$;

create table if not exists public.site_events(
 id uuid primary key default gen_random_uuid(),
 created_at timestamptz not null default now(),
 kind text not null check (kind in ('visit','quote','text','call','email','social')),
 summary text not null default '' check (length(summary)<=600),
 source text not null default 'direct' check (length(source)<=20),
 lang text not null default 'en' check (lang in ('en','es')),
 session uuid not null
);
create index if not exists site_events_created on public.site_events(created_at desc);
alter table public.site_events enable row level security;
revoke all on public.site_events from anon, authenticated;
grant select on public.site_events to authenticated;
drop policy if exists site_events_admin_read on public.site_events;
create policy site_events_admin_read on public.site_events
 for select to authenticated using (public.is_admin());

-- The only way the website writes an event. Drops repeats and caps volume so
-- nobody can flood the owner's alerts. No contact details are accepted.
create or replace function public.log_site_event(
 p_kind text, p_summary text, p_source text, p_lang text, p_session uuid)
returns void language plpgsql security definer set search_path to '' as $$
declare s text := left(btrim(coalesce(p_summary,'')),600);
begin
 if p_kind is null or p_session is null
  or p_kind not in ('visit','quote','text','call','email','social') then return; end if;
 perform pg_advisory_xact_lock(hashtext('site_events'));
 if p_kind='visit' then
  if exists(select 1 from public.site_events where session=p_session and kind='visit') then return; end if;
  if (select count(*) from public.site_events where kind='visit' and created_at>now()-interval '1 hour')>=2000 then return; end if;
 else
  if exists(select 1 from public.site_events where session=p_session and kind=p_kind and summary=s
   and created_at>now()-interval '30 minutes') then return; end if;
  if (select count(*) from public.site_events where session=p_session and kind<>'visit' and created_at>now()-interval '1 hour')>=12 then return; end if;
  if (select count(*) from public.site_events where kind<>'visit' and created_at>now()-interval '1 hour')>=60 then return; end if;
 end if;
 insert into public.site_events(kind,summary,source,lang,session) values(
  p_kind, s,
  case when p_source in ('facebook','instagram','tiktok','youtube','marketplace','offerup','group','referral','google') then p_source else 'direct' end,
  case when p_lang='es' then 'es' else 'en' end, p_session);
end $$;
revoke all on function public.log_site_event(text,text,text,text,uuid) from public;
grant execute on function public.log_site_event(text,text,text,text,uuid) to anon, authenticated;

create or replace function public.traffic_summary(p_days integer default 7)
returns table(source text, visits bigint, quotes bigint, texts bigint, calls bigint)
language sql stable security definer set search_path to '' as $$
 select e.source, count(*) filter (where kind='visit'), count(*) filter (where kind='quote'),
  count(*) filter (where kind='text'), count(*) filter (where kind='call')
 from public.site_events e
 where public.is_admin() and e.created_at>now()-make_interval(days=>least(greatest(p_days,1),365))
 group by 1 order by 2 desc
$$;
revoke all on function public.traffic_summary(integer) from public, anon;
grant execute on function public.traffic_summary(integer) to authenticated;

-- Reuse the existing alert webhook definition, so no secret is written here.
do $$
declare def text;
begin
 select pg_get_triggerdef(t.oid) into def from pg_trigger t
 where t.tgname='notify_sell_submissions' and t.tgrelid='public.sell_submissions'::regclass;
 if def is null then raise notice 'No alert webhook here; activity is recorded without alerts.'; return; end if;
 drop trigger if exists notify_site_events on public.site_events;
 def := replace(replace(def,'TRIGGER notify_sell_submissions','TRIGGER notify_site_events'),
  'ON public.sell_submissions FOR EACH ROW','ON public.site_events FOR EACH ROW WHEN (new.kind <> ''visit'')');
 execute def;
end $$;
