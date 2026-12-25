-- Use an isolated development database. Exercise the form's named arguments.
begin;
set local role anon;
do $$
declare request_id uuid;
begin
  request_id := public.request_device(
    p_name=>'DD test', p_contact=>'dd-test@example.invalid', p_device=>'TEST console',
    p_category=>'Gaming', p_budget_cents=>34525, p_condition=>'Good',
    p_notes=>'Two controllers', p_consent=>true
  );
  if request_id is null then raise exception 'Missing request ID'; end if;
  perform public.request_device('DD test','512-555-0182','TEST phone',null,null,null,null,true);
  begin
    perform 1 from public.device_requests;
    raise exception 'Unexpected anonymous read privilege';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.request_device('DD test','(512) 555-0182','test PHONE',null,null,null,null,true);
    raise exception 'Duplicate accepted';
  exception when unique_violation then null;
  end;
  begin
    perform public.request_device('DD test','5125550183','TEST console',null,null,null,null,false);
    raise exception 'Missing consent accepted';
  exception when check_violation then null;
  end;
  begin
    perform public.request_device('DD test','abcde','TEST console',null,null,null,null,true);
    raise exception 'Invalid contact accepted';
  exception when check_violation then null;
  end;
end $$;
reset role;
do $$
begin
  if (select count(*) from public.device_requests where contact='dd-test@example.invalid'
      and wanted='TEST console' and category='Gaming' and condition_text='Good'
      and notes='Two controllers' and max_price_cents=34525 and consent and contact_consent
      and notify_restock and status='open') <> 1
  then raise exception 'Unexpected device request fields'; end if;
end $$;
rollback;
