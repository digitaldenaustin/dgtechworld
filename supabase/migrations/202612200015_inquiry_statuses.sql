-- Preserve the existing seller lifecycle and all original pickup statuses.
-- Existing unknown values fail the transaction rather than being rewritten.
begin;
alter table public.pickup_requests drop constraint if exists pickup_requests_status_check;
alter table public.pickup_requests add constraint pickup_requests_status_check
 check(status in ('new','contacted','pickup_scheduled','confirmed','completed','cancelled','no_show'));
alter table public.sell_submissions drop constraint if exists sell_submissions_status_check;
alter table public.sell_submissions add constraint sell_submissions_status_check
 check(status in ('new','reviewing','offered','accepted','declined','closed','contacted','pickup_scheduled','confirmed','no_show','completed','cancelled'));
commit;
