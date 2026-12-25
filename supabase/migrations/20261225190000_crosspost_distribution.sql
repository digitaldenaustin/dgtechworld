-- Cross-posting distribution queue (PREVIEW / dev first; do not apply to
-- production without owner approval). Website publish creates one task per
-- channel; price/sold/unpublish create sync tasks. Craigslist excluded.
-- No external posting or spend happens in the database.
create table if not exists public.distribution_tasks (
  id text primary key,
  product_id uuid references public.products(id) on delete cascade,
  channel text not null check (channel in (
    'facebook_marketplace','offerup','nextdoor','facebook_groups',
    'facebook_page_post','instagram_post','facebook_reel',
    'instagram_reel','tiktok')),
  action text not null check (action in ('publish','update_price','mark_sold','remove')),
  status text not null default 'pending_approval'
    check (status in ('pending_approval','approved','posted','failed','skipped','cancelled')),
  caption_en text not null default '', caption_es text not null default '',
  price_cents integer, photo_paths text[] not null default '{}',
  external_url text, attempts integer not null default 0, last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists distribution_tasks_product_idx
  on public.distribution_tasks(product_id, status);
alter table public.distribution_tasks enable row level security;
drop policy if exists distribution_tasks_admin_all on public.distribution_tasks;
create policy distribution_tasks_admin_all on public.distribution_tasks
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
revoke all on public.distribution_tasks from anon;
grant select, insert, update, delete on public.distribution_tasks to authenticated;

create or replace function public.enqueue_distribution_tasks()
returns trigger language plpgsql security definer set search_path='' as $$
declare act text; ch text; cap_en text; cap_es text; photos text[];
begin
  if coalesce(new.is_test,false) then return new; end if;
  if tg_op='INSERT' then
    act := case when new.is_published and new.status<>'sold' then 'publish' end;
  elsif new.status='sold' and old.status is distinct from 'sold' then act:='mark_sold';
  elsif old.is_published and not new.is_published then act:='remove';
  elsif not old.is_published and new.is_published then act:='publish';
  elsif new.is_published and new.price_cents is distinct from old.price_cents then act:='update_price';
  end if;
  if act is null then return new; end if;
  select coalesce(array_agg(storage_path order by sort_order),'{}')
    into photos from public.product_images where product_id=new.id;
  if act in ('mark_sold','remove') then
    cap_en := 'SOLD: '||new.title||'. No longer available. More tested electronics: dgtechworld.com';
    cap_es := 'VENDIDO: '||new.title||'. Ya no está disponible. Más electrónicos probados: dgtechworld.com';
  else
    cap_en := new.title||' — $'||coalesce((new.price_cents/100)::text,'?')||E'\nCondition: '||coalesce(new.condition,'')
      ||case when new.unlocked then E'\nFactory unlocked for all carriers — No SIM Restrictions.' else '' end
      ||E'\nExact-item photos. Austin-area pickup; inspect and test before paying.'
      ||E'\nCash only, firm price, no trades, no holds. First come, first served.'
      ||E'\nCall/text 512-593-7387\nhttps://dgtechworld.com/products/'||new.slug;
    cap_es := new.title||' — $'||coalesce((new.price_cents/100)::text,'?')||E'\nCondición: '||coalesce(new.condition,'')
      ||case when new.unlocked then E'\nDesbloqueado para todas las compañías — Sin restricciones de SIM.' else '' end
      ||E'\nFotos del artículo exacto. Recogida en el área de Austin; inspecciona y prueba antes de pagar.'
      ||E'\nEfectivo, precio firme, sin cambios ni apartados. Primero en llegar, primero en comprar.'
      ||E'\nLlama/texto 512-593-7387\nhttps://dgtechworld.com/products/'||new.slug;
  end if;
  foreach ch in array array['facebook_marketplace','offerup','nextdoor','facebook_groups',
      'facebook_page_post','instagram_post','facebook_reel','instagram_reel','tiktok'] loop
    insert into public.distribution_tasks
      (id,product_id,channel,action,caption_en,caption_es,price_cents,photo_paths)
    values ('xp-'||new.id||'-'||ch||'-'||act,new.id,ch,act,cap_en,cap_es,new.price_cents,photos)
    on conflict (id) do update set
      caption_en=excluded.caption_en, caption_es=excluded.caption_es,
      price_cents=excluded.price_cents, photo_paths=excluded.photo_paths,
      updated_at=now()
      where public.distribution_tasks.status in ('pending_approval','approved','failed');
  end loop;
  return new;
end $$;
drop trigger if exists products_distribution_queue on public.products;
create trigger products_distribution_queue
  after insert or update of is_published,status,price_cents on public.products
  for each row execute function public.enqueue_distribution_tasks();
