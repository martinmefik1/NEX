-- Chat organization and the per-user spoiler state are private across devices.
create table public.nex_folders (
 id uuid primary key default gen_random_uuid(), actor uuid not null default auth.uid() references public.nex_profiles(id) on delete cascade,
 title text not null check(length(btrim(title)) between 1 and 28), items text[] not null default '{}',
 created_at timestamptz not null default now(), check(cardinality(items)<=500 and pg_column_size(items)<40000)
);
create index nex_folders_owner on public.nex_folders(actor);
create table public.nex_opened (
 actor uuid not null default auth.uid() references public.nex_profiles(id) on delete cascade,
 message uuid not null, primary key(actor,message)
);
alter table public.nex_folders enable row level security;
alter table public.nex_opened enable row level security;
revoke all on public.nex_folders,public.nex_opened from public,anon,authenticated;
grant select,insert(title,items),update(title,items),delete on public.nex_folders to authenticated;
grant select,insert(message) on public.nex_opened to authenticated;
create policy personal_folders on public.nex_folders to authenticated
 using (actor=(select auth.uid()) and (select nex_private.mfa_satisfied()))
 with check (actor=(select auth.uid()) and (select nex_private.mfa_satisfied()));
create policy my_opens on public.nex_opened for select to authenticated
 using (actor=(select auth.uid()) and (select nex_private.mfa_satisfied()));
create policy mark_open on public.nex_opened for insert to authenticated
 with check (actor=(select auth.uid()) and (select nex_private.mfa_satisfied()) and
   (exists(select from public.nex_messages m where m.id=message and m.hidden_body is not null)
    or exists(select from public.nex_room_messages m where m.id=message and m.hidden_body is not null)));

-- Only the two participants can see WebRTC session descriptions. No audio or video is stored here.
create table public.nex_calls (
 id uuid primary key, caller uuid not null default auth.uid() references public.nex_profiles(id) on delete cascade,
 callee uuid not null references public.nex_profiles(id) on delete cascade,
 state text not null default 'ringing' check(state in ('ringing','accepted','ended','declined','busy')),
 video boolean not null, offer text, answer text,
 created_at timestamptz not null default now(), expires_at timestamptz not null default (now()+interval '45 seconds'),
 check(caller<>callee),check(length(offer)<=64000 and length(answer)<=64000)
);
create index nex_incoming on public.nex_calls(callee,expires_at);
create index nex_outgoing on public.nex_calls(caller,created_at);
create index nex_call_expiry on public.nex_calls(expires_at);
alter table public.nex_calls enable row level security;
revoke all on public.nex_calls from public,anon,authenticated;
grant select,insert(id,callee,offer,video),update(state,answer) on public.nex_calls to authenticated;
create policy call_parties on public.nex_calls for select to authenticated
 using ((select auth.uid()) in (caller,callee) and (select nex_private.mfa_satisfied()));
create policy start_call on public.nex_calls for insert to authenticated
 with check (caller=(select auth.uid()) and (select nex_private.mfa_satisfied()) and offer like 'v=0%');
create policy change_call on public.nex_calls for update to authenticated
 using ((select auth.uid()) in (caller,callee) and expires_at>now() and (select nex_private.mfa_satisfied()))
 with check ((select auth.uid()) in (caller,callee) and (select nex_private.mfa_satisfied()));
create function nex_private.call_transition() returns trigger language plpgsql set search_path='' as $$
begin
 if tg_op='INSERT' then
   perform pg_advisory_xact_lock(hashtextextended(new.caller::text,34));
   if exists(select from public.nex_calls where caller=new.caller and state='ringing' and expires_at>now())
     or (select count(*) from public.nex_calls where caller=new.caller and created_at>now()-interval '1 minute')>=12
     then raise exception 'Caller busy'; end if;
   return new;
 end if;
 if old.state='ringing' and new.state='accepted' and old.callee=auth.uid() and new.answer like 'v=0%' then
    new.expires_at:=now()+interval '8 hours';
 elsif old.state in ('ringing','accepted') and (new.state='ended' or
    (old.state='ringing' and new.state in ('declined','busy') and old.callee=auth.uid())) then
    new.offer:=null;new.answer:=null;new.expires_at:=now()+interval '65 seconds';
 else raise exception 'Invalid call transition';end if;
 return new;
end $$;
create trigger nex_call_state before insert or update on public.nex_calls for each row execute function nex_private.call_transition();
alter publication supabase_realtime add table public.nex_calls, public.nex_folders;
select cron.schedule('nex-expire-calls','* * * * *','delete from public.nex_calls where expires_at<now()');

-- Service-only preparation. A failed password update does not burn the recovery code.
alter table public.nex_recovery_codes add column rotation uuid, add column claim_until timestamptz;
create function public.nex_prepare_password(p_username text,p_digest text,p_rotation uuid,p_actor uuid)
returns uuid language plpgsql security invoker set search_path='' as $$
declare v_id uuid;
begin
 update public.nex_recovery_codes c set rotation=p_rotation,claim_until=clock_timestamp()+interval '30 seconds'
 from public.nex_profiles p
 where c.user_id=p.id and p.username=p_username and (p_actor is null or p_actor=p.id)
 and c.digest=p_digest and c.used_at is null and (c.claim_until is null or c.claim_until<clock_timestamp())
 returning c.user_id into v_id;
 return v_id;
end $$;
revoke all on function public.nex_prepare_password(text,text,uuid,uuid) from public,anon,authenticated;
grant execute on function public.nex_prepare_password(text,text,uuid,uuid) to service_role;
-- Auth's admin endpoint updates the password and app_metadata in one transaction.
-- Defer inspection until both changes have been applied. User metadata cannot authorize this.
create function nex_private.require_recovery() returns trigger language plpgsql security definer set search_path='' as $$
declare token text;
begin
 if new.deleted_at is not null or not exists(select from public.nex_profiles where id=new.id) then return null;end if;
 select raw_app_meta_data->>'nex_password_change' into token from auth.users where id=new.id;
 update public.nex_recovery_codes set used_at=clock_timestamp(),rotation=null,claim_until=null
 where user_id=new.id and rotation::text=token and claim_until>=clock_timestamp() and used_at is null;
 if not found then raise exception 'Recovery code required'; end if;
 return null;
end $$;
revoke all on function nex_private.require_recovery() from public,anon,authenticated;
create constraint trigger nex_password_proof after update of encrypted_password on auth.users
 deferrable initially deferred for each row
 when (old.encrypted_password is distinct from new.encrypted_password and coalesce(old.encrypted_password,'')<>'' and coalesce(new.encrypted_password,'')<>'')
 execute function nex_private.require_recovery();
notify pgrst,'reload schema';
