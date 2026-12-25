do $setup$
declare ddl text;
begin
 if exists(select from pg_trigger where tgname='notify_sell_submissions' and tgrelid='public.sell_submissions'::regclass) and not exists(select from pg_trigger where tgname='notify_device_inquiry' and tgrelid='public.device_requests'::regclass) then
 select pg_get_triggerdef(oid) into strict ddl from pg_trigger where tgname='notify_sell_submissions' and tgrelid='public.sell_submissions'::regclass and tgtype=5;
 if not starts_with(ddl,'CREATE TRIGGER notify_sell_submissions AFTER INSERT ON public.sell_submissions FOR EACH ROW EXECUTE FUNCTION supabase_functions.http_request(') then raise exception 'Unexpected webhook definition';end if;
 execute replace(ddl,'CREATE TRIGGER notify_sell_submissions AFTER INSERT ON public.sell_submissions FOR EACH ROW','CREATE TRIGGER notify_device_inquiry AFTER INSERT ON public.device_requests FOR EACH ROW');
 end if;
exception when others then raise exception 'Could not configure the new device request webhook';
end$setup$;
