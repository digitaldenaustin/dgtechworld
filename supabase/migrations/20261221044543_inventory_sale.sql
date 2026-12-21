-- Single-unit inventory only. Leave standalone historical sales and photo rows alone.
begin;
create or replace function public.record_inventory_sale(entry jsonb, purchase integer)
returns uuid language plpgsql security invoker set search_path='' as $$
declare
  item public.products%rowtype;
  receipt uuid;
  basis integer;
  sale_day date := (entry->>'sold_at')::date;
begin
  if public.is_admin() is not true then raise exception 'Administrator required'; end if;
  select * into strict item from public.products
    where id=(entry->>'product_id')::uuid for update;
  if item.quantity<>1 or item.status in ('sold','archived') or item.is_test
      or exists(select 1 from public.sales where product_id=item.id) then
    raise exception 'Check product status, previous sales and quantity';
  end if;
  if purchase<0 or (item.cost_cents is not null and purchase is distinct from item.cost_cents)
    or coalesce((entry->>'sale_price_cents')::integer,0)<=0 then raise exception 'Check sale price or refresh product costs'; end if;
  basis:=coalesce(purchase,0)+item.repair_cost_cents+item.transport_cost_cents+
    item.advertising_cost_cents+item.accessories_cost_cents;
  if basis is distinct from (entry->>'cost_cents')::integer then raise exception 'Refresh product costs'; end if;
  insert into public.sales(product_id,product_title,channel,sold_at,sale_price_cents,cost_cents,
    fees_cents,shipping_cents,tax_cents,packaging_cents,other_expenses_cents,notes,customer_name)
  values(item.id,item.title,entry->>'channel',(sale_day+time '12:00') at time zone 'America/Chicago',
    (entry->>'sale_price_cents')::integer,basis,(entry->>'fees_cents')::integer,
    (entry->>'shipping_cents')::integer,(entry->>'tax_cents')::integer,
    (entry->>'packaging_cents')::integer,(entry->>'other_expenses_cents')::integer,
    entry->>'notes',entry->>'customer_name') returning id into receipt;
  update public.products set status='sold',is_published=false,sold_date=sale_day,
    cost_cents=purchase,cost_verified=case when item.cost_cents is null then purchase is not null else item.cost_verified end
    where id=item.id;
  if not found then raise exception 'Inventory update failed'; end if;
  update public.listings set status='sold',sold_date=sale_day where product_id=item.id
    and status not in ('sold','removed','cancelled','expired','archived');
  return receipt;
end $$;
revoke all on function public.record_inventory_sale(jsonb,integer) from public,anon;
grant execute on function public.record_inventory_sale(jsonb,integer) to authenticated;
commit;
