-- Phase 2: accessories cost, expense->sale link, sell-photo abuse hardening.
-- Idempotent; safe to rerun. Dev DB only until production plan is approved.
begin;

alter table public.products
  add column if not exists accessories_cost_cents integer not null default 0
  check (accessories_cost_cents >= 0);

alter table public.expenses
  add column if not exists sale_id uuid references public.sales(id) on delete set null;
create index if not exists expenses_sale_idx on public.expenses (sale_id);
create index if not exists expenses_date_idx on public.expenses (expense_date desc);

-- Sell submissions: cap stored photo paths, validate path shape.
alter table public.sell_submissions
  drop constraint if exists sell_submissions_photo_cap;
alter table public.sell_submissions
  add constraint sell_submissions_photo_cap
  check (coalesce(array_length(photo_urls, 1), 0) <= 6);

-- Storage buckets: size + MIME limits (defense in depth with client checks).
update storage.buckets
   set file_size_limit = 5242880,  -- 5 MB
       allowed_mime_types = array['image/jpeg','image/png','image/webp',
                                  'image/heic','image/heif']
 where id = 'sell-submissions';
update storage.buckets
   set file_size_limit = 10485760, -- 10 MB admin product photos
       allowed_mime_types = array['image/jpeg','image/png','image/webp',
                                  'image/heic','image/heif']
 where id = 'product-images';

-- Tighten anonymous sell-photo insert: only under sell/<uuid>/<file>.<ext>,
-- no overwrite (insert-only policy; upsert would need update policy).
drop policy if exists sell_photos_public_insert on storage.objects;
create policy sell_photos_public_insert on storage.objects
  for insert to anon, authenticated
  with check (
    bucket_id = 'sell-submissions'
    and name ~ '^sell/[0-9a-f-]{36}/[A-Za-z0-9._-]+\.(jpg|jpeg|png|webp|heic|heif)$'
  );

commit;
