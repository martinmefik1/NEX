-- NEX 0.12. Chat, profile and channel additions.
alter table public.nex_profiles add column cover text not null default ''
 check(cover='' or (length(cover)<=480000 and cover ~ '^data:image/jpeg;base64,[a-zA-Z0-9+/=]+$'));
grant select(cover),update(cover),insert(cover) on public.nex_profiles to authenticated;

alter table public.nex_rooms add column avatar_url text not null default ''
 check(avatar_url='' or (length(avatar_url)<=300000 and avatar_url ~ '^data:image/jpeg;base64,[a-zA-Z0-9+/=]+$'));
grant select(avatar_url),update(avatar_url),insert(avatar_url) on public.nex_rooms to authenticated;
grant delete on public.nex_rooms to authenticated;
create policy remove_room on public.nex_rooms for delete to authenticated using(owner_id=(select auth.uid()));

alter table public.nex_room_members add column is_admin boolean not null default false,
 add column invitation_seen boolean not null default true;
alter table public.nex_room_members alter column invitation_seen set default false;
grant select(is_admin,invitation_seen),update(is_admin) on public.nex_room_members to authenticated;
create policy assign_admin on public.nex_room_members for update to authenticated
 using(nex_private.room_owner(room_id) and user_id<>(select auth.uid()))
 with check(nex_private.room_owner(room_id) and user_id<>(select auth.uid()));

create function nex_private.room_manager(p_room uuid)
returns boolean language sql stable security definer set search_path='' as $$
 select nex_private.room_owner(p_room) or exists (
  select from public.nex_room_members m where m.room_id=p_room and m.user_id=auth.uid() and m.is_admin)
$$;
revoke execute on function nex_private.room_manager(uuid) from public,anon;
grant execute on function nex_private.room_manager(uuid) to authenticated;
create or replace function nex_private.room_can_post(p_room uuid)
returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.nex_rooms r join public.nex_room_members m on m.room_id=r.id
 where r.id=p_room and m.user_id=auth.uid() and (r.kind='group' or r.owner_id=auth.uid() or m.is_admin))
$$;
alter policy room_members_add on public.nex_room_members with check(nex_private.room_manager(room_id));
alter policy room_edit on public.nex_rooms using(nex_private.room_manager(id)) with check(nex_private.room_manager(id));
create policy admin_remove on public.nex_room_members for delete to authenticated using(
 nex_private.room_manager(room_id) and not is_admin and exists(
 select from public.nex_rooms r where r.id=room_id and r.owner_id<>user_id));
create policy admin_moderate on public.nex_room_messages for delete to authenticated using(nex_private.room_manager(room_id));

-- Deliver new invitation notices once across logins. Acknowledgements cannot grant rights.
create function nex_private.read_invites()
returns table(room uuid,title text,kind text) language sql security definer set search_path='' as $$
 update public.nex_room_members m set invitation_seen=true
 from public.nex_rooms r where r.id=m.room_id and m.user_id=auth.uid() and not m.invitation_seen
 and r.owner_id<>m.user_id and nex_private.has_profile() and nex_private.mfa_satisfied()
 returning r.id,r.title,r.kind
$$;
create function public.nex_invites()
returns table(room uuid,title text,kind text) language sql security invoker set search_path='' as $$
 select * from nex_private.read_invites()
$$;
revoke all on function nex_private.read_invites(),public.nex_invites() from public,anon;
grant execute on function nex_private.read_invites(),public.nex_invites() to authenticated;

create function nex_private.room_totals()
returns table(room uuid, members bigint,online bigint,manager boolean,pending boolean)
language sql stable security definer set search_path='' as $$
 select r.id,count(*),count(*) filter(where exists(
  select from nex_private.live_devices d where d.actor=m.user_id and d.active and d.stamp>now()-interval '38 seconds')),
 (r.owner_id=auth.uid() or me.is_admin), (not me.invitation_seen and r.owner_id<>auth.uid())
 from public.nex_rooms r join public.nex_room_members me on me.room_id=r.id and me.user_id=auth.uid()
 join public.nex_room_members m on m.room_id=r.id
 where nex_private.mfa_satisfied() and nex_private.has_profile()
 group by r.id,me.is_admin,me.invitation_seen
$$;
create function public.nex_room_totals()
returns table(room uuid,members bigint,online bigint,manager boolean,pending boolean)
language sql stable security invoker set search_path='' as $$select * from nex_private.room_totals()$$;
revoke all on function nex_private.room_totals(),public.nex_room_totals() from public,anon;
grant execute on function nex_private.room_totals(),public.nex_room_totals() to authenticated;

-- Body is the public preview. Spoiler text never enters old clients' notification previews.
alter table public.nex_messages add column hidden_body text check(hidden_body is null or
 (body='Скрытое сообщение' and length(hidden_body) between 1 and 4000));
alter table public.nex_room_messages add column hidden_body text check(hidden_body is null or
 (body='Скрытое сообщение' and length(hidden_body) between 1 and 4000));
grant select(hidden_body),insert(hidden_body),update(hidden_body) on public.nex_messages,public.nex_room_messages to authenticated;
create trigger guard_message_spoiler before update of hidden_body on public.nex_messages for each row execute function nex_private.message_change();
create trigger guard_room_spoiler before update of hidden_body on public.nex_room_messages for each row execute function nex_private.message_change();

-- Store pending messages separately. No participant can see another sender's queue.
create table public.nex_outbox(
 id uuid primary key default gen_random_uuid(),
 sender_id uuid not null default auth.uid() references public.nex_profiles(id) on delete cascade,
 room_id uuid references public.nex_rooms(id) on delete cascade,
 recipient_id uuid references public.nex_profiles(id) on delete cascade,
 body text not null check(length(btrim(body)) between 1 and 4000),
 hidden_body text check(hidden_body is null or (body='Скрытое сообщение' and length(hidden_body) between 1 and 4000)),
 media text check(media in ('photo','file')), reply_id uuid,
 due timestamptz not null, failed boolean not null default false,
 check(num_nonnulls(room_id,recipient_id)=1 and sender_id is distinct from recipient_id)
);
create index nex_outbox_due on public.nex_outbox(due) where not failed;
create index nex_outbox_sender on public.nex_outbox(sender_id);
create index nex_outbox_recipient on public.nex_outbox(recipient_id);
create index nex_outbox_room on public.nex_outbox(room_id);
alter table public.nex_outbox enable row level security;
revoke all on public.nex_outbox from anon,public,authenticated;
grant select,delete,insert(id,recipient_id,room_id,body,hidden_body,media,reply_id,due) on public.nex_outbox to authenticated;
create policy own_queue on public.nex_outbox for all to authenticated
 using(sender_id=(select auth.uid()) and (select nex_private.mfa_satisfied()) and (select nex_private.has_profile()))
 with check(sender_id=(select auth.uid()) and (select nex_private.mfa_satisfied()) and (select nex_private.has_profile())
 and due>now() and (room_id is null or nex_private.room_can_post(room_id)));

-- Runs as the cron job owner only, never exposed through the API.
create function nex_private.dispatch_due()
returns integer language plpgsql security invoker set search_path='' as $$
declare item public.nex_outbox;sent int:=0;
begin
 for item in select * from public.nex_outbox where not failed and due<=now() order by due limit 100 for update skip locked loop
  begin
   if item.room_id is not null then
    if not exists (select from public.nex_room_members m join public.nex_rooms r on r.id=m.room_id
      where m.room_id=item.room_id and m.user_id=item.sender_id and (r.kind='group' or m.is_admin or r.owner_id=item.sender_id))
       then raise insufficient_privilege; end if;
    insert into public.nex_room_messages(id,sender_id,room_id,body,hidden_body,media,reply_id)
     values(item.id,item.sender_id,item.room_id,item.body,item.hidden_body,item.media,item.reply_id);
   else
    insert into public.nex_messages(id,sender_id,recipient_id,body,hidden_body,media,reply_id)
     values(item.id,item.sender_id,item.recipient_id,item.body,item.hidden_body,item.media,item.reply_id);
   end if;
   delete from public.nex_outbox where id=item.id;
   sent:=sent+1;
  exception when others then update public.nex_outbox set failed=true where id=item.id;
  end;
 end loop;
 return sent;
end $$;
revoke all on function nex_private.dispatch_due() from public,anon,authenticated;
create extension if not exists pg_cron;
select cron.schedule('nex-outbox','5 seconds','select nex_private.dispatch_due()');

-- Keep the first image compatible with earlier clients. Fetch the album only on demand.
alter table public.nex_official_posts add column gallery text[] not null default '{}',
 add column gallery_size int generated always as (cardinality(gallery)) stored,
 add column collected boolean not null default false;
grant select(gallery,gallery_size,collected),insert(gallery),update(gallery) on public.nex_official_posts to authenticated;
create function nex_private.gallery_stamp() returns trigger language plpgsql set search_path='' as $$
declare f text;
begin
 if cardinality(new.gallery)>19 or (cardinality(new.gallery)>0 and new.photo is null) then raise exception 'album';end if;
 foreach f in array new.gallery loop
  if f is null or length(f)>480000 or f !~ '^data:image/jpeg;base64,[a-zA-Z0-9+/=]+$' then raise exception 'invalid picture';end if;
 end loop;
 if tg_op='UPDATE' and new.gallery is distinct from old.gallery and new.photo is not null then new.photo_version=gen_random_uuid();end if;
 return new;
end $$;
create trigger validate_album before insert or update of gallery,photo on public.nex_official_posts for each row execute function nex_private.gallery_stamp();
-- Phone visibility and the rest of the profile must commit together.
-- The caller keeps all normal RLS restrictions and column grants.
create or replace function public.nex_save_profile(details jsonb,
 contact_number text default null, show_contact boolean default false)
returns void language plpgsql security invoker set search_path='' as $$
begin
 update public.nex_profiles p
 set display_name=details->>'display_name', username=details->>'username',
     status_text=details->>'status_text', bio=details->>'bio',
     profile_color=details->>'profile_color', city=details->>'city',
     occupation=details->>'occupation', website=details->>'website',
     cover=coalesce(details->>'cover',p.cover),
     avatar_url=coalesce(details->>'avatar_url',p.avatar_url)
 where p.id=(select auth.uid());
 if not found then
   raise exception 'Profile not available' using errcode='42501';
 end if;
 if contact_number is not null then
   insert into public.nex_card_numbers(number_text,visible)
   values(contact_number,show_contact)
   on conflict(actor) do update
     set number_text=excluded.number_text,visible=excluded.visible;
 end if;
end
$$;
revoke all on function public.nex_save_profile(jsonb,text,boolean) from public,anon;
grant execute on function public.nex_save_profile(jsonb,text,boolean) to authenticated;
notify pgrst,'reload schema';
