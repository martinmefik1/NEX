-- Keep Web Push out of active sessions, including Safari and the installed PWA.
create or replace function public.nex_visible_users(people uuid[])
returns table(actor uuid) language sql stable security definer set search_path='' as $$
 select distinct l.actor from nex_private.live_devices l
 where l.actor=any(people) and l.active and l.stamp>now()-interval '23 seconds'
$$;
revoke all on function public.nex_visible_users(uuid[]) from public,anon,authenticated;
grant execute on function public.nex_visible_users(uuid[]) to service_role;
