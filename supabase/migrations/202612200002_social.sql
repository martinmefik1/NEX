-- NEX 0.10.0. Only the reader's own list is affected by hiding or pinning a thread.
update storage.buckets set file_size_limit=52428800 where id='nex-chat';
alter table public.nex_messages drop constraint nex_messages_media_check,
 add check(media in ('photo','voice','file','round')), add column forwarded boolean not null default false, add column reply_id uuid;
alter table public.nex_room_messages drop constraint nex_room_messages_media_check,
 add check(media in ('photo','voice','file','round')), add column forwarded boolean not null default false, add column reply_id uuid;
grant insert(forwarded,reply_id),select(forwarded,reply_id) on public.nex_messages to authenticated;
grant insert(forwarded,reply_id),select(forwarded,reply_id) on public.nex_room_messages to authenticated;
alter table public.nex_activity drop constraint nex_activity_action_check,add check(action in ('type','sticker','file','photo','voice','round'));
create table public.nex_thread_prefs(
 actor uuid default auth.uid() references public.nex_profiles(id) on delete cascade, kind text check(kind in ('room','dm')),target uuid,
 pinned boolean default false not null, muted boolean default false not null, flagged boolean default false not null,
 cleared timestamptz,primary key(actor,kind,target));
alter table public.nex_thread_prefs enable row level security;
revoke all on public.nex_thread_prefs from public,anon,authenticated;
grant select on public.nex_thread_prefs to authenticated,service_role;
grant insert(kind,target,pinned,muted,flagged,cleared),update(pinned,muted,flagged,cleared,kind,target) on public.nex_thread_prefs to authenticated;
create policy personal on public.nex_thread_prefs for all to authenticated
 using (actor=(select auth.uid()) and (select nex_private.mfa_satisfied()))
 with check (actor=(select auth.uid()) and (select nex_private.mfa_satisfied()) and (select nex_private.has_profile()));
alter publication supabase_realtime add table public.nex_thread_prefs;

create table public.nex_reactions(
 actor uuid default auth.uid() references public.nex_profiles(id) on delete cascade,
 dm uuid references public.nex_messages(id) on delete cascade,
 room uuid references public.nex_room_messages(id) on delete cascade,
 mark text not null check(mark in ('❤️','👍','😂','🔥','👏','🎉','😮','😢','👎','🤝','😍','💯')),
 check(num_nonnulls(dm,room)=1),id uuid default gen_random_uuid() primary key,
 unique(actor,dm),unique(actor,room));
create index nex_reactions_dm on public.nex_reactions(dm);
create index nex_reactions_room on public.nex_reactions(room);
alter table public.nex_reactions enable row level security;
revoke all on public.nex_reactions from public,anon,authenticated;
grant select,insert(dm,room,mark),update(mark),delete on public.nex_reactions to authenticated;
create policy read_mark on public.nex_reactions for select to authenticated using(
 (select nex_private.mfa_satisfied()) and (exists(select from public.nex_messages m where m.id=dm) or exists(select from public.nex_room_messages m where m.id=room)));
create policy add_mark on public.nex_reactions for insert to authenticated with check(
 actor=(select auth.uid()) and (select nex_private.mfa_satisfied()) and (exists(select from public.nex_messages m where m.id=dm) or exists(select from public.nex_room_messages m where m.id=room)));
create policy change_mark on public.nex_reactions for update to authenticated using(actor=(select auth.uid()) and (select nex_private.mfa_satisfied())) with check(actor=(select auth.uid()) and (select nex_private.mfa_satisfied()));
create policy remove_mark on public.nex_reactions for delete to authenticated using(actor=(select auth.uid()) and (select nex_private.mfa_satisfied()));
alter publication supabase_realtime add table public.nex_reactions;

create table public.nex_feed(
 id uuid default gen_random_uuid() primary key,author uuid not null default auth.uid() references public.nex_profiles(id) on delete cascade,
 story boolean default false not null,created_at timestamptz default now() not null,body text default '' not null check(length(body)<=3000),
 photo text check(length(photo)<=480000 and left(photo,23)='data:image/jpeg;base64,' and substring(photo from 24) !~ '[^a-zA-Z0-9+/=]'),
 has_photo boolean generated always as (photo is not null) stored,
 check(length(btrim(body))>0 or photo is not null));
create index nex_author_feed on public.nex_feed(author,created_at desc);
alter table public.nex_feed enable row level security;
revoke all on public.nex_feed from public,anon,authenticated;
grant select,insert(story,body,photo),delete on public.nex_feed to authenticated;
create policy view_feed on public.nex_feed for select to authenticated using((select nex_private.has_profile()) and (select nex_private.mfa_satisfied()) and (not story or created_at>now()-interval '24 hours'));
create policy publish on public.nex_feed for insert to authenticated with check(author=(select auth.uid()) and (select nex_private.has_profile()) and (select nex_private.mfa_satisfied()));
create policy remove on public.nex_feed for delete to authenticated using(author=(select auth.uid()) and (select nex_private.mfa_satisfied()));
create function nex_private.code_state() returns table(issued int,remaining int) language sql stable security definer set search_path='' as $$
 select count(*)::int,count(*) filter(where used_at is null)::int from public.nex_recovery_codes where user_id=auth.uid() and nex_private.has_profile() and nex_private.mfa_satisfied()
$$;
create function public.nex_code_state() returns table(issued int,remaining int) language sql stable security invoker set search_path='' as $$select * from nex_private.code_state()$$;
create function nex_private.online_contacts(ids uuid[]) returns table(person uuid) language sql stable security definer set search_path='' as $$
 select distinct actor from nex_private.live_devices where active and stamp>now()-interval '38 seconds' and actor=any(ids[1:300]) and nex_private.has_profile() and nex_private.mfa_satisfied()
$$;
create function public.nex_online(ids uuid[]) returns table(person uuid) language sql stable security invoker set search_path='' as $$select * from nex_private.online_contacts(ids)$$;
revoke all on function public.nex_code_state(),nex_private.code_state(),public.nex_online(uuid[]),nex_private.online_contacts(uuid[]) from public,anon;
grant execute on function public.nex_code_state(),nex_private.code_state(),public.nex_online(uuid[]),nex_private.online_contacts(uuid[]) to authenticated;
