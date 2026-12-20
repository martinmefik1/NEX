
create table public.nex_reads(
 reader uuid references public.nex_profiles(id) on delete cascade default auth.uid(),
 kind text check(kind in ('dm','room')), target uuid, seen timestamptz not null,
 primary key(reader,kind,target));
create index nex_reads_target on public.nex_reads(kind,target);
alter table public.nex_reads enable row level security;
revoke all on public.nex_reads from anon, authenticated;
grant select on public.nex_reads to authenticated;
create policy read_progress on public.nex_reads for select to authenticated using (
 (select nex_private.mfa_satisfied()) and (reader=(select auth.uid()) or
 (kind='dm' and target=(select auth.uid())) or (kind='room' and nex_private.room_member(target))));
insert into public.nex_reads select recipient_id,'dm',sender_id,max(created_at) from public.nex_messages group by recipient_id,sender_id;
insert into public.nex_reads select m.user_id,'room',m.room_id,max(x.created_at) from public.nex_room_members m join public.nex_room_messages x using(room_id) group by m.user_id,m.room_id;
alter publication supabase_realtime add table public.nex_reads;
create function nex_private.advance_thread(k text,t uuid,mid uuid) returns void language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); stamp timestamptz;
begin
 if u is null or not nex_private.mfa_satisfied() then return; end if;
 if k='dm' then select created_at into stamp from public.nex_messages where id=mid and ((sender_id=u and recipient_id=t) or (sender_id=t and recipient_id=u));
 elsif k='room' and nex_private.room_member(t) then select created_at into stamp from public.nex_room_messages where id=mid and room_id=t;
 end if;
 if stamp is not null then
 insert into public.nex_reads as r values(u,k,t,stamp) on conflict(reader,kind,target) do update set seen=excluded.seen where r.seen<excluded.seen;
 end if;
end $$;
create function public.nex_read(k text,t uuid,mid uuid) returns void language sql security invoker set search_path='' as $$select nex_private.advance_thread(k,t,mid)$$;
create function nex_private.message_change() returns trigger language plpgsql set search_path='' as $$
begin
 if old.media is not null then raise exception 'attachment'; end if;
 new.edited_at=clock_timestamp();return new;
end $$;

alter table public.nex_messages add column media text check(media in ('photo','file','voice')),add column edited_at timestamptz;
grant select(media,edited_at),insert(media),update(body) on public.nex_messages to authenticated;
create policy own_text on public.nex_messages for update to authenticated using (sender_id=auth.uid()) with check (sender_id=auth.uid());
create trigger changed before update of body on public.nex_messages for each row execute function nex_private.message_change();
create view public.nex_dm_inbox with(security_invoker=true) as
with msgs as (select *,case when sender_id=auth.uid() then recipient_id else sender_id end as contact from public.nex_messages),
progress as (select target,max(seen) filter(where reader=auth.uid()) as mine from public.nex_reads where kind='dm' group by target)
select distinct on (contact) m.*,count(*) filter(where sender_id<>auth.uid() and created_at>coalesce(mine,'-infinity')) over(partition by contact) as unread
from msgs m left join progress on contact=target order by contact,created_at desc,id desc;
revoke all on public.nex_dm_inbox from anon;
grant select on public.nex_dm_inbox to authenticated;

alter table public.nex_room_messages add column media text check(media in ('photo','file','voice')),add column edited_at timestamptz;
grant select(media,edited_at),insert(media),update(body) on public.nex_room_messages to authenticated;
create policy own_text on public.nex_room_messages for update to authenticated using (sender_id=auth.uid() and nex_private.room_can_post(room_id)) with check (sender_id=auth.uid() and nex_private.room_can_post(room_id));
create trigger changed before update of body on public.nex_room_messages for each row execute function nex_private.message_change();
create view public.nex_room_inbox with(security_invoker=true) as
with msgs as (select *,room_id as contact from public.nex_room_messages),
progress as (select target,max(seen) filter(where reader=auth.uid()) as mine from public.nex_reads where kind='room' group by target)
select distinct on (contact) m.*,count(*) filter(where sender_id<>auth.uid() and created_at>coalesce(mine,'-infinity')) over(partition by contact) as unread
from msgs m left join progress on contact=target order by contact,created_at desc,id desc;
revoke all on public.nex_room_inbox from anon;
grant select on public.nex_room_inbox to authenticated;

create table public.nex_activity(
 actor uuid primary key default auth.uid() references public.nex_profiles(id) on delete cascade,
 kind text check(kind in ('dm','room')),target uuid,
 action text check(action in ('type','sticker','photo','file','voice')), stamp timestamptz default now());
alter table public.nex_activity enable row level security;
revoke all on public.nex_activity from authenticated,anon;
grant select on public.nex_activity to authenticated;
create policy visible_activity on public.nex_activity for select to authenticated using (
 (select nex_private.mfa_satisfied()) and (actor=(select auth.uid()) or (kind='dm' and target=(select auth.uid())) or (kind='room' and nex_private.room_member(target))));
alter publication supabase_realtime add table public.nex_activity;
create table nex_private.live_devices(
 actor uuid references public.nex_profiles(id) on delete cascade, device uuid, stamp timestamptz,active boolean, primary key(actor,device));
alter table public.nex_push_subscriptions add column foreground_until timestamptz;
create function nex_private.pulse(dev uuid,visible boolean,ep text,k text,t uuid,a text) returns void language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid();
begin
 if u is null or not nex_private.has_profile() or not nex_private.mfa_satisfied() then return;end if;
 if dev is not null then
 insert into nex_private.live_devices values(u,dev,now(),visible)
 on conflict(actor,device) do update set stamp=now(),active=visible;
 if ep is not null then update public.nex_push_subscriptions set foreground_until=case when visible then now()+interval '27 seconds' end where endpoint=ep and user_id=u;end if;
 end if;
 if k is not null and t is not null and (k='dm' or (k='room' and nex_private.room_can_post(t))) then
 insert into public.nex_activity values(u,k,t,a,now()) on conflict(actor) do update set kind=k,target=t,action=a,stamp=now();
 end if;
end $$;
create function public.nex_pulse(dev uuid,visible boolean,ep text,k text,t uuid,a text) returns void language sql security invoker set search_path='' as $$select nex_private.pulse(dev,visible,ep,k,t,a)$$;
create function nex_private.last_visit(who uuid) returns table(visited timestamptz,online boolean) language sql stable security definer set search_path='' as $$
select max(stamp),bool_or(active and stamp>now()-interval '38 seconds') from nex_private.live_devices where actor=who and nex_private.mfa_satisfied() and nex_private.has_profile() $$;
create function public.nex_visit(who uuid) returns table(visited timestamptz,online boolean) language sql stable security invoker set search_path='' as $$select * from nex_private.last_visit(who)$$;
insert into storage.buckets(id,name,public,file_size_limit) values('nex-chat','nex-chat',false,20971520);
create policy nex_put on storage.objects for insert to authenticated with check(bucket_id='nex-chat' and nex_private.mfa_satisfied() and nex_private.has_profile() and name ~ ('^'||auth.uid()::text||'/(dm|room)/[a-f0-9-]{36}$'));
create policy nex_get on storage.objects for select to authenticated using(bucket_id='nex-chat' and nex_private.mfa_satisfied() and (
 owner_id=auth.uid()::text or exists(select from public.nex_messages m where m.media is not null and name=m.sender_id::text||'/dm/'||m.id::text)
 or exists(select from public.nex_room_messages m where m.media is not null and name=m.sender_id::text||'/room/'||m.id::text)));
create policy nex_remove on storage.objects for delete to authenticated using(bucket_id='nex-chat' and nex_private.mfa_satisfied() and owner_id=auth.uid()::text);
alter table public.nex_messages add column pinned_at timestamptz;
alter table public.nex_room_messages add column pinned_at timestamptz;
grant select(pinned_at) on public.nex_messages to authenticated; grant select(pinned_at) on public.nex_room_messages to authenticated;
create function nex_private.toggle_pin(k text,mid uuid,enabled boolean) returns boolean language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); dt timestamptz:=case when enabled then now() end;
begin
 if u is null or not nex_private.mfa_satisfied() or not nex_private.has_profile() then return false;end if;
 if k='dm' then update public.nex_messages set pinned_at=dt where id=mid and u in(sender_id,recipient_id);
 elsif k='room' then update public.nex_room_messages set pinned_at=dt where id=mid and nex_private.room_member(room_id) and (sender_id=u or nex_private.room_owner(room_id));
 else return false;end if;
 return found;
end $$;
create function public.nex_pin(k text,mid uuid,enabled boolean) returns boolean language sql security invoker set search_path='' as $$select nex_private.toggle_pin(k,mid,enabled)$$;
do $$
declare f regprocedure;
begin
 for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname in ('nex_private','public') and p.proname in ('toggle_pin','nex_pin','nex_read','advance_thread','pulse','nex_pulse','last_visit','nex_visit') loop
 execute format('revoke execute on function %s from public,anon',f);
 execute format('grant execute on function %s to authenticated',f);
 end loop;
end $$;
