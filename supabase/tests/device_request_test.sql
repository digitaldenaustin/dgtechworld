-- Run only on an isolated test DB after 014. No production webhooks.
begin;
set local role anon;
select public.request_device('TEST console', 34500, 'dd-test@example.org', 'Test', '78728', true);
select public.request_device('TEST console', 34500, 'dd-test@example.org', 'Test', '78728', true);
do $$
begin
  begin
    perform 1 from public.device_requests;
    raise exception 'Unexpected anonymous read privilege';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.request_device('TEST console', 34500, 'dd-test@example.org', 'Test', '78728', false);
    raise exception 'Missing consent accepted';
  exception when raise_exception then
    if sqlerrm <> 'Invalid request' then raise; end if;
  end;
end $$;
reset role;
do $$
begin
  if (select count(*) from public.device_requests where contact='dd-test@example.org'
      and max_price_cents=34500 and consent and notify_restock and status='open') <> 1
  then raise exception 'Unexpected row count'; end if;
end $$;
rollback;
