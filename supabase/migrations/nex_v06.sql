begin;
-- Groups and channels. Client cannot assign owners, senders, or roles.
create table public.nex_rooms (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references public.nex_profiles(id) on delete cascade,
  kind text not null check (kind in ('group','channel')),
  title text not null check (char_length(btrim(title)) between 1 and 70),
  description text not null default '' check (char_length(description)<=300),
  created_at timestamptz not null default now()
);
create table public.nex_room_members(
  room_id uuid not null references public.nex_rooms(id) on delete cascade,
  user_id uuid not null references public.nex_profiles(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key(room_id,user_id)
);
create index nex_room_members_user_idx on public.nex_room_members(user_id,room_id);
create table public.nex_room_messages(
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.nex_rooms(id) on delete cascade,
  sender_id uuid not null default auth.uid() references public.nex_profiles(id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 4000),
  created_at timestamptz not null default now()
);
create index nex_room_messages_room_created_idx on public.nex_room_messages(room_id, created_at desc, id);
create index nex_rooms_owner_idx on public.nex_rooms(owner_id);
create index nex_room_messages_sender_idx on public.nex_room_messages(sender_id);
alter table public.nex_rooms enable row level security;
alter table public.nex_room_members enable row level security;
alter table public.nex_room_messages enable row level security;
revoke all on public.nex_rooms,public.nex_room_members,public.nex_room_messages from public,anon,authenticated;
grant select on public.nex_rooms,public.nex_room_members,public.nex_room_messages to authenticated;
grant insert(kind,title,description),update(title,description) on public.nex_rooms to authenticated;
grant insert(room_id,user_id),delete on public.nex_room_members to authenticated;
grant insert(id,room_id,body) on public.nex_room_messages to authenticated;

create function nex_private.room_member(p_room uuid)
returns boolean language sql stable security definer set search_path=''
as $$ select auth.uid() is not null and exists(select 1 from public.nex_room_members where room_id=p_room and user_id=auth.uid()); $$;
create function nex_private.room_owner(p_room uuid)
returns boolean language sql stable security definer set search_path=''
as $$ select auth.uid() is not null and exists(select 1 from public.nex_rooms where id=p_room and owner_id=auth.uid()); $$;
create function nex_private.room_can_post(p_room uuid)
returns boolean language sql stable security definer set search_path=''
as $$ select auth.uid() is not null and exists(select 1 from public.nex_rooms r join public.nex_room_members m on m.room_id=r.id where r.id=p_room and m.user_id=auth.uid() and (r.kind='group' or r.owner_id=auth.uid())); $$;
revoke all on function nex_private.room_member(uuid),nex_private.room_owner(uuid),nex_private.room_can_post(uuid) from public,anon,authenticated;
grant execute on function nex_private.room_member(uuid),nex_private.room_owner(uuid),nex_private.room_can_post(uuid) to authenticated;
create function nex_private.room_add_owner()
returns trigger language plpgsql security definer set search_path=''
as $$ begin insert into public.nex_room_members(room_id,user_id) values(new.id,new.owner_id); return new; end $$;
revoke all on function nex_private.room_add_owner() from public,anon,authenticated;
create trigger nex_room_owner_added after insert on public.nex_rooms for each row execute function nex_private.room_add_owner();

create policy room_read on public.nex_rooms for select to authenticated using (owner_id=(select auth.uid()) or nex_private.room_member(id));
create policy room_create on public.nex_rooms for insert to authenticated with check(owner_id=(select auth.uid()) and (select nex_private.has_profile()));
create policy room_edit on public.nex_rooms for update to authenticated using(owner_id=(select auth.uid())) with check(owner_id=(select auth.uid()));
create policy room_members_read on public.nex_room_members for select to authenticated using(nex_private.room_member(room_id));
create policy room_members_add on public.nex_room_members for insert to authenticated with check(nex_private.room_owner(room_id));
create policy room_members_leave on public.nex_room_members for delete to authenticated using(
 (user_id=(select auth.uid()) or nex_private.room_owner(room_id)) and not exists(select 1 from public.nex_rooms r where r.id=room_id and r.owner_id=user_id)
);
create policy room_messages_read on public.nex_room_messages for select to authenticated using(nex_private.room_member(room_id));
create policy room_messages_send on public.nex_room_messages for insert to authenticated with check(sender_id=(select auth.uid()) and nex_private.room_can_post(room_id));
create policy room_mfa on public.nex_rooms as restrictive for all to authenticated using((select nex_private.mfa_satisfied()) and not coalesce((auth.jwt()->>'is_anonymous')::boolean,false)) with check((select nex_private.mfa_satisfied()) and not coalesce((auth.jwt()->>'is_anonymous')::boolean,false));
create policy room_member_mfa on public.nex_room_members as restrictive for all to authenticated using((select nex_private.mfa_satisfied()) and not coalesce((auth.jwt()->>'is_anonymous')::boolean,false)) with check((select nex_private.mfa_satisfied()) and not coalesce((auth.jwt()->>'is_anonymous')::boolean,false));
create policy room_msg_mfa on public.nex_room_messages as restrictive for all to authenticated using((select nex_private.mfa_satisfied()) and not coalesce((auth.jwt()->>'is_anonymous')::boolean,false)) with check((select nex_private.mfa_satisfied()) and not coalesce((auth.jwt()->>'is_anonymous')::boolean,false));
alter publication supabase_realtime add table public.nex_rooms,public.nex_room_members,public.nex_room_messages;

-- Service-role-only security records. Never expose recovery or pairing digests.
create table public.nex_recovery_codes (
 digest text primary key check (digest ~ '^[0-9a-f]{64}$'),
 user_id uuid not null references auth.users(id) on delete cascade,
 created_at timestamptz not null default now(),
 used_at timestamptz
);
create index nex_recovery_user_idx on public.nex_recovery_codes(user_id);
create table public.nex_pair_requests (
 id uuid primary key,
 scan_hash text not null check(scan_hash ~ '^[0-9a-f]{64}$'),
 pc_hash text not null check(pc_hash ~ '^[0-9a-f]{64}$'),
 approved_user uuid references auth.users(id) on delete cascade,
 expires_at timestamptz not null default now()+interval '3 minutes'
);
create index nex_pair_expiry_idx on public.nex_pair_requests(expires_at);
create table public.nex_security_limits (
 key text not null, bucket bigint not null, attempts integer not null default 1,
 primary key(key,bucket)
);
alter table public.nex_recovery_codes enable row level security;
alter table public.nex_pair_requests enable row level security;
alter table public.nex_security_limits enable row level security;
revoke all on public.nex_recovery_codes, public.nex_pair_requests, public.nex_security_limits from public,anon,authenticated;
grant select,insert,update,delete on public.nex_recovery_codes, public.nex_pair_requests, public.nex_security_limits to service_role;
create function public.nex_issue_codes(p_user uuid,p_digests text[])
returns boolean language plpgsql security invoker set search_path=''
as $$
begin
 if cardinality(p_digests)<>3 then raise exception 'three codes required'; end if;
 perform pg_advisory_xact_lock(hashtextextended(p_user::text,0));
 if exists(select 1 from public.nex_recovery_codes where user_id=p_user) then return false; end if;
 insert into public.nex_recovery_codes(user_id,digest) select p_user,unnest(p_digests);
 return true;
end $$;
create function public.nex_claim_code(p_username text,p_digest text)
returns uuid language plpgsql security invoker set search_path=''
as $$
declare v_id uuid;
begin
 update public.nex_recovery_codes c set used_at=now()
 from public.nex_profiles p
 where c.user_id=p.id and p.username=p_username and c.digest=p_digest and c.used_at is null
 returning c.user_id into v_id;
 return v_id;
end $$;
create function public.nex_rate_limit(p_key text,p_bucket bigint,p_max integer)
returns boolean language plpgsql security invoker set search_path=''
as $$
declare n integer;
begin
 insert into public.nex_security_limits(key,bucket) values(p_key,p_bucket)
 on conflict(key,bucket) do update set attempts=public.nex_security_limits.attempts+1
 returning attempts into n;
 return n<=p_max;
end $$;
revoke all on function public.nex_issue_codes(uuid,text[]),public.nex_claim_code(text,text),public.nex_rate_limit(text,bigint,integer) from public,anon,authenticated;
grant execute on function public.nex_issue_codes(uuid,text[]),public.nex_claim_code(text,text),public.nex_rate_limit(text,bigint,integer) to service_role;
commit;
