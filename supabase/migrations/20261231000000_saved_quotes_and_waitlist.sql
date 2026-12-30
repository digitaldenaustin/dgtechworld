-- Saved quotes: a seller emails a priced quote to themselves. The range is
-- held through the end of the third day (Austin time).
create table if not exists public.saved_quotes(
 id uuid primary key default gen_random_uuid(),
 created_at timestamptz not null default now(),
 email text not null check (length(email)<=120 and email ~ '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'),
 trade_id uuid not null references public.trade_catalog(id) on delete cascade,
 model text not null,
 answers jsonb not null,
 low_cents integer not null check (low_cents>0),
 high_cents integer not null check (high_cents>=low_cents),
 remind boolean not null default false,
 lang text not null default 'en' check (lang in ('en','es')),
 source text not null default 'direct' check (length(source)<=20),
 expires_at timestamptz not null,
 reminded_at timestamptz
);
create index if not exists saved_quotes_created on public.saved_quotes(created_at desc);
alter table public.saved_quotes enable row level security;
revoke all on public.saved_quotes from anon, authenticated;
grant select on public.saved_quotes to authenticated;
drop policy if exists saved_quotes_admin_read on public.saved_quotes;
create policy saved_quotes_admin_read on public.saved_quotes for select to authenticated using (public.is_admin());

create or replace function public.save_quote(
 p_email text, p_device uuid, p_answers jsonb, p_remind boolean, p_lang text, p_source text)
returns table(id uuid, expires_at timestamptz)
language plpgsql security definer set search_path to '' as $$
declare
 e text := lower(btrim(coalesce(p_email,'')));
 a jsonb := '{}'::jsonb; k text; r record; m text; old record;
begin
 if length(e)>120 or e !~ '^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$' then
  raise exception 'Invalid email' using errcode='23514'; end if;
 foreach k in array array['grade','size','working','owned','damage','back','unlocked'] loop
  a := a || jsonb_build_object(k, left(coalesce(p_answers->>k,''),20));
 end loop;
 -- The price always comes from admin pricing, never from the visitor.
 select * into r from public.trade_estimate(p_device,a);
 if r.low is null then raise exception 'No online price' using errcode='23514'; end if;
 select t.model into m from public.trade_catalog t where t.id=p_device;
 perform pg_advisory_xact_lock(hashtext('saved_quotes'));
 -- Saving the same quote again returns the first one and sends nothing new.
 select q.id, q.expires_at into old from public.saved_quotes q
  where q.email=e and q.trade_id=p_device and q.answers=a and q.expires_at>now()
  order by q.created_at desc limit 1;
 if old.id is not null then return query select old.id, old.expires_at; return; end if;
 if (select count(*) from public.saved_quotes q where q.email=e and q.created_at>now()-interval '1 day')>=3
  or (select count(*) from public.saved_quotes q where q.created_at>now()-interval '1 hour')>=30 then
  raise exception 'Too many saved quotes' using errcode='54000'; end if;
 return query insert into public.saved_quotes as q(email,trade_id,model,answers,low_cents,high_cents,remind,lang,source,expires_at)
  values(e,p_device,m,a,r.low,r.high,coalesce(p_remind,false),
   case when p_lang='es' then 'es' else 'en' end,
   case when p_source in ('facebook','instagram','tiktok','youtube','marketplace','offerup','group','referral','google') then p_source else 'direct' end,
   (date_trunc('day',now() at time zone 'America/Chicago')+interval '4 days') at time zone 'America/Chicago')
  returning q.id, q.expires_at;
end $$;
revoke all on function public.save_quote(text,uuid,jsonb,boolean,text,text) from public;
grant execute on function public.save_quote(text,uuid,jsonb,boolean,text,text) to anon, authenticated;

-- Opens a quote from its emailed link. Never returns the email address.
create or replace function public.get_saved_quote(p_id uuid)
returns table(trade_id uuid, model text, answers jsonb, low integer, high integer, expires_at timestamptz)
language sql stable security definer set search_path to '' as $$
 select q.trade_id,q.model,q.answers,q.low_cents,q.high_cents,q.expires_at
 from public.saved_quotes q where q.id=p_id and q.expires_at>now()
$$;
revoke all on function public.get_saved_quote(uuid) from public;
grant execute on function public.get_saved_quote(uuid) to anon, authenticated;

-- One opt-in reminder, from 10 AM Austin time the day before the quote ends.
create or replace function public.send_quote_reminders() returns integer
language plpgsql security definer set search_path to '' as $$
declare n integer;
begin
 update public.saved_quotes set reminded_at=now()
 where id in (select id from public.saved_quotes where remind and reminded_at is null
  and now()>=expires_at-interval '38 hours' and now()<expires_at-interval '12 hours'
  order by created_at limit 40);
 get diagnostics n = row_count; return n;
end $$;
revoke all on function public.send_quote_reminders() from public, anon, authenticated;

-- Waitlist: the language of each request, and one recorded message per
-- buyer and device. Only the owner can write a message.
alter table public.device_requests add column if not exists lang text not null default 'en' check (lang in ('en','es'));
drop function if exists public.request_device(text,text,text,text,integer,text,text,boolean);
create or replace function public.request_device(p_name text, p_contact text, p_device text, p_category text,
 p_budget_cents integer, p_condition text, p_notes text, p_consent boolean, p_lang text default 'en')
returns uuid language plpgsql security definer set search_path to '' as $$
declare request_id uuid;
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
    notes, consent, contact_consent, notify_restock, status, lang
  ) values (
    btrim(p_name), btrim(p_contact), btrim(p_device), nullif(btrim(p_category),''),
    p_budget_cents, nullif(btrim(p_condition),''), nullif(btrim(p_notes),''),
    true, true, true, 'open', case when p_lang='es' then 'es' else 'en' end
  ) returning id into request_id;
  return request_id;
exception when unique_violation then
  raise exception 'Duplicate request' using errcode='23505';
end $$;
revoke all on function public.request_device(text,text,text,text,integer,text,text,boolean,text) from public;
grant execute on function public.request_device(text,text,text,text,integer,text,text,boolean,text) to anon, authenticated;

create table if not exists public.waitlist_messages(
 id uuid primary key default gen_random_uuid(),
 created_at timestamptz not null default now(),
 request_id uuid not null references public.device_requests(id) on delete cascade,
 product_id uuid not null references public.products(id) on delete cascade,
 channel text not null check (channel in ('text','email','skip')),
 body text not null default '' check (length(body)<=1000),
 to_email text,
 lang text not null default 'en',
 unique(request_id,product_id)
);
alter table public.waitlist_messages enable row level security;
revoke all on public.waitlist_messages from anon, authenticated;
grant select, insert, delete on public.waitlist_messages to authenticated;
drop policy if exists waitlist_messages_admin on public.waitlist_messages;
create policy waitlist_messages_admin on public.waitlist_messages for all to authenticated
 using (public.is_admin()) with check (public.is_admin());

-- The address always comes from an open request whose sender agreed to contact.
create or replace function public.prepare_waitlist_message() returns trigger
language plpgsql security definer set search_path to '' as $$
declare d record;
begin
 select contact,lang,status,(consent and contact_consent is not false) as ok into d
  from public.device_requests where id=new.request_id;
 new.to_email := null; new.lang := coalesce(d.lang,'en');
 if new.channel='skip' then new.body := ''; return new; end if;
 if d.ok is not true or d.status='closed' then raise exception 'This buyer did not agree to contact' using errcode='23514'; end if;
 if length(btrim(new.body))<5 then raise exception 'Write a message first' using errcode='23514'; end if;
 if new.channel='email' then
  if position('@' in d.contact)=0 then raise exception 'No email address on this request' using errcode='23514'; end if;
  new.to_email := btrim(d.contact);
 end if;
 return new;
end $$;
drop trigger if exists prepare_waitlist_message on public.waitlist_messages;
create trigger prepare_waitlist_message before insert on public.waitlist_messages
 for each row execute function public.prepare_waitlist_message();

-- Alerts and emails reuse the existing webhook, copied so its secret stays in the database.
do $$
declare def text;
begin
 select pg_get_triggerdef(t.oid) into def from pg_trigger t
 where t.tgname='notify_sell_submissions' and t.tgrelid='public.sell_submissions'::regclass;
 if def is null then raise notice 'No alert webhook here; nothing will be emailed.'; return; end if;
 drop trigger if exists notify_saved_quotes on public.saved_quotes;
 drop trigger if exists notify_quote_reminder on public.saved_quotes;
 drop trigger if exists notify_waitlist_messages on public.waitlist_messages;
 execute replace(replace(def,'TRIGGER notify_sell_submissions','TRIGGER notify_saved_quotes'),'ON public.sell_submissions','ON public.saved_quotes');
 execute replace(replace(replace(def,'TRIGGER notify_sell_submissions','TRIGGER notify_quote_reminder'),'AFTER INSERT','AFTER UPDATE OF reminded_at'),
  'ON public.sell_submissions FOR EACH ROW','ON public.saved_quotes FOR EACH ROW WHEN (old.reminded_at is null and new.reminded_at is not null)');
 execute replace(replace(def,'TRIGGER notify_sell_submissions','TRIGGER notify_waitlist_messages'),
  'ON public.sell_submissions FOR EACH ROW','ON public.waitlist_messages FOR EACH ROW WHEN (new.channel = ''email'')');
end $$;

do $$
begin
 if exists(select 1 from pg_extension where extname='pg_cron') then
  perform cron.schedule('quote-reminders','5 * * * *','select public.send_quote_reminders()');
 end if;
end $$;
