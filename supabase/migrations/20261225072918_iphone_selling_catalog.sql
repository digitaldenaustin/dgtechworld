-- Apple Support 108044, US model names and capacities reviewed 2026-12-25.
-- One atomic edition per family. Specifications are maintained separately from admin-editable price data.
create table public.selling_catalogs(
 family text primary key,
 specs jsonb not null,
 book jsonb not null,
 revision integer not null default 1,
 updated_at timestamptz not null default now()
);
alter table public.selling_catalogs enable row level security;
revoke all on public.selling_catalogs from public,anon,authenticated;
grant select, update(book) on public.selling_catalogs to authenticated;
create policy pricing_owner on public.selling_catalogs for all to authenticated using(public.is_admin()) with check(public.is_admin());

create function public.catalog_bounds(item jsonb, rules jsonb)
returns table(low integer,high integer) language sql immutable set search_path='' as $$
 with input as (select (item->>'base')::integer b, rules||(item->'over') r)
 select coalesce((item->>'min')::integer,b+(r->>'Fair')::integer+(r->>(item->'caps'->>0))::integer),
 coalesce((item->>'max')::integer,b+(r->>'Premium')::integer+(r->>(item->'caps'->>-1))::integer)
 from input
$$;
revoke all on function public.catalog_bounds(jsonb,jsonb) from public,anon,authenticated;
create function public.validate_selling_catalog() returns trigger
language plpgsql security definer set search_path='' as $$
declare
 rules jsonb:=new.book->'rules'; items jsonb:=new.book->'rows'; item jsonb; k text; v jsonb;
 base_keys text[]:=array['Fair','Good','Excellent','Premium'];
 allowed text[]:=base_keys||array['64GB','128GB','256GB','512GB','1TB','2TB'];
 ids text[]:='{}'; names text[]:='{}'; bounds record;
begin
 if new.family<>'iphone' or jsonb_typeof(rules) is distinct from 'object' or not (rules ?& allowed)
 or jsonb_typeof(items) is distinct from 'array' or jsonb_array_length(items) not between 1 and 500 then raise exception 'Invalid catalog'; end if;
 for k,v in select * from jsonb_each(rules) loop
 if not(k=any(allowed)) or jsonb_typeof(v)<>'number' or v::text !~ '^[0-9]{1,8}$' then raise exception 'Invalid surcharge'; end if;
 end loop;
 for item in select value from jsonb_array_elements(items) loop
 if not (item ?& array['id','name','base','caps','over','active','min','max']) or jsonb_typeof(item->'active')<>'boolean'
 or jsonb_typeof(item->'name')<>'string' or (item->>'name') !~ '^iPhone [A-Za-z0-9() .+-]{1,64}$'
 or jsonb_typeof(item->'id')<>'string' or (item->>'id') !~ '^[a-zA-Z0-9-]{1,64}$'
 or jsonb_typeof(item->'caps')<>'array' or jsonb_typeof(item->'over')<>'object'
 or item->>'id'=any(ids) or lower(trim(item->>'name'))=any(names) then raise exception 'Invalid or duplicate model'; end if;
 ids:=array_append(ids,item->>'id'); names:=array_append(names,lower(trim(item->>'name')));
 if (item->'caps') is distinct from coalesce(new.specs->(item->>'name'),'[]'::jsonb)
 or ((item->>'active')::boolean and jsonb_array_length(item->'caps')=0) then raise exception 'Unverified configuration'; end if;
 for k,v in select * from jsonb_each(item->'over') loop
 if not (k=any(base_keys) or (item->'caps') ? k) or jsonb_typeof(v)<>'number' or v::text !~ '^[0-9]{1,8}$' then raise exception 'Invalid model surcharge'; end if;
 end loop;
 foreach k in array array['base','min','max'] loop
 v:=item->k;
 if v='null'::jsonb and k<>'base' then continue; end if;
 if jsonb_typeof(v)<>'number' or v::text !~ '^[0-9]{1,8}$' then raise exception 'Invalid cents'; end if;
 end loop;
 select * into bounds from public.catalog_bounds(item,rules);
 if bounds.low>bounds.high or ((item->>'active')::boolean and (bounds.low is null or bounds.high is null)) then raise exception 'Invalid price range'; end if;
 end loop;
 if tg_op='UPDATE' then
 if exists(select from jsonb_array_elements(old.book->'rows') x where not (x->>'id'=any(ids))) then raise exception 'Deactivate models instead of deleting'; end if;
 new.revision:=old.revision+1;
 end if;
 new.updated_at:=clock_timestamp();
 return new;
end $$;
revoke all on function public.validate_selling_catalog() from public,anon,authenticated;
create trigger validate_catalog before insert or update on public.selling_catalogs for each row execute function public.validate_selling_catalog();
insert into public.selling_catalogs(family,specs,book) values ('iphone',
'{"iPhone 13 mini":["128GB","256GB","512GB"],"iPhone 13":["128GB","256GB","512GB"],"iPhone 13 Pro":["128GB","256GB","512GB","1TB"],"iPhone 13 Pro Max":["128GB","256GB","512GB","1TB"],"iPhone SE (3rd generation)":["64GB","128GB","256GB"],"iPhone 14":["128GB","256GB","512GB"],"iPhone 14 Plus":["128GB","256GB","512GB"],"iPhone 14 Pro":["128GB","256GB","512GB","1TB"],"iPhone 14 Pro Max":["128GB","256GB","512GB","1TB"],"iPhone 15":["128GB","256GB","512GB"],"iPhone 15 Plus":["128GB","256GB","512GB"],"iPhone 15 Pro":["128GB","256GB","512GB","1TB"],"iPhone 15 Pro Max":["256GB","512GB","1TB"],"iPhone 16e":["128GB","256GB","512GB"],"iPhone 16":["128GB","256GB","512GB"],"iPhone 16 Plus":["128GB","256GB","512GB"],"iPhone 16 Pro":["128GB","256GB","512GB","1TB"],"iPhone 16 Pro Max":["256GB","512GB","1TB"],"iPhone 17e":["256GB","512GB"],"iPhone 17":["256GB","512GB"],"iPhone Air":["256GB","512GB","1TB"],"iPhone 17 Pro":["256GB","512GB","1TB"],"iPhone 17 Pro Max":["256GB","512GB","1TB","2TB"],"iPhone 18 Pro":["256GB","512GB","1TB","2TB"],"iPhone 18 Pro Max":["256GB","512GB","1TB","2TB"],"iPhone Duo":["256GB","512GB","1TB","2TB"]}',
'{"rules":{"Fair":0,"Good":2000,"Excellent":3500,"Premium":5000,"64GB":0,"128GB":0,"256GB":3000,"512GB":6000,"1TB":9000,"2TB":15000},"rows":[{"id":"ip1","name":"iPhone 13 mini","base":7000,"active":true,"caps":["128GB","256GB","512GB"],"over":{},"min":null,"max":null},{"id":"ip2","name":"iPhone 13","base":8000,"active":true,"caps":["128GB","256GB","512GB"],"over":{},"min":null,"max":null},{"id":"ip3","name":"iPhone 13 Pro","base":12500,"active":true,"caps":["128GB","256GB","512GB","1TB"],"over":{},"min":null,"max":null},{"id":"ip4","name":"iPhone 13 Pro Max","base":13500,"active":true,"caps":["128GB","256GB","512GB","1TB"],"over":{},"min":null,"max":null},{"id":"ip5","name":"iPhone SE (3rd generation)","base":7000,"active":true,"caps":["64GB","128GB","256GB"],"over":{},"min":null,"max":null},{"id":"ip6","name":"iPhone 14","base":12500,"active":true,"caps":["128GB","256GB","512GB"],"over":{},"min":null,"max":null},{"id":"ip7","name":"iPhone 14 Plus","base":13500,"active":true,"caps":["128GB","256GB","512GB"],"over":{},"min":null,"max":null},{"id":"ip8","name":"iPhone 14 Pro","base":16500,"active":true,"caps":["128GB","256GB","512GB","1TB"],"over":{},"min":null,"max":null},{"id":"ip9","name":"iPhone 14 Pro Max","base":18500,"active":true,"caps":["128GB","256GB","512GB","1TB"],"over":{},"min":null,"max":null},{"id":"ip10","name":"iPhone 15","base":18000,"active":true,"caps":["128GB","256GB","512GB"],"over":{},"min":null,"max":null},{"id":"ip11","name":"iPhone 15 Plus","base":20000,"active":true,"caps":["128GB","256GB","512GB"],"over":{},"min":null,"max":null},{"id":"ip12","name":"iPhone 15 Pro","base":25000,"active":true,"caps":["128GB","256GB","512GB","1TB"],"over":{},"min":null,"max":null},{"id":"ip13","name":"iPhone 15 Pro Max","base":28000,"active":true,"caps":["256GB","512GB","1TB"],"over":{},"min":null,"max":null},{"id":"ip14","name":"iPhone 16e","base":20000,"active":true,"caps":["128GB","256GB","512GB"],"over":{},"min":null,"max":null},{"id":"ip15","name":"iPhone 16","base":28000,"active":true,"caps":["128GB","256GB","512GB"],"over":{},"min":null,"max":null},{"id":"ip16","name":"iPhone 16 Plus","base":32000,"active":true,"caps":["128GB","256GB","512GB"],"over":{},"min":null,"max":null},{"id":"ip17","name":"iPhone 16 Pro","base":35000,"active":true,"caps":["128GB","256GB","512GB","1TB"],"over":{},"min":null,"max":null},{"id":"ip18","name":"iPhone 16 Pro Max","base":40000,"active":true,"caps":["256GB","512GB","1TB"],"over":{},"min":null,"max":null},{"id":"ip19","name":"iPhone 17e","base":35000,"active":true,"caps":["256GB","512GB"],"over":{},"min":null,"max":null},{"id":"ip20","name":"iPhone 17","base":38000,"active":true,"caps":["256GB","512GB"],"over":{},"min":null,"max":null},{"id":"ip21","name":"iPhone Air","base":40000,"active":true,"caps":["256GB","512GB","1TB"],"over":{},"min":null,"max":null},{"id":"ip22","name":"iPhone 17 Pro","base":50000,"active":true,"caps":["256GB","512GB","1TB"],"over":{},"min":null,"max":null},{"id":"ip23","name":"iPhone 17 Pro Max","base":55000,"active":true,"caps":["256GB","512GB","1TB","2TB"],"over":{},"min":null,"max":null},{"id":"ip24","name":"iPhone 18 Pro","base":70000,"active":true,"caps":["256GB","512GB","1TB","2TB"],"over":{},"min":null,"max":null},{"id":"ip25","name":"iPhone 18 Pro Max","base":75000,"active":true,"caps":["256GB","512GB","1TB","2TB"],"over":{},"min":null,"max":null},{"id":"ip26","name":"iPhone Duo","base":134300,"active":true,"caps":["256GB","512GB","1TB","2TB"],"over":{},"min":null,"max":null}]}');
create function public.iphone_price_ranges() returns table(model text,minimum_cents integer,maximum_cents integer)
language sql stable security definer set search_path='' as $$
select r->>'name', b.low,b.high from public.selling_catalogs c
cross join lateral jsonb_array_elements(c.book->'rows') with ordinality as x(r,n)
cross join lateral public.catalog_bounds(r,c.book->'rules') b
where family='iphone' and r->'active'='true'::jsonb and c.specs ? (r->>'name')
order by n desc
$$;
revoke all on function public.iphone_price_ranges() from public;
grant execute on function public.iphone_price_ranges() to anon,authenticated;
notify pgrst,'reload schema';
