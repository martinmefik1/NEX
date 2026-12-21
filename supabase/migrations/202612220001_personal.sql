-- Login decisions are private to the account, never NEX NEWS publications.
create table nex_private.approved_sessions (
 id uuid primary key references auth.sessions(id) on delete cascade, confirmed_at timestamptz not null default now()
);
alter table nex_private.approved_sessions enable row level security;
revoke all on nex_private.approved_sessions from public,anon,authenticated;
create or replace function nex_private.mfa_satisfied() returns boolean language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and
   (auth.jwt()->>'session_id' is null or exists(select from auth.sessions s where
    s.id=(auth.jwt()->>'session_id')::uuid and s.user_id=auth.uid() and (s.not_after is null or s.not_after>now())))
 and ((auth.jwt()->>'aal')='aal2' or not exists(select from auth.mfa_factors where user_id=auth.uid() and status='verified'))
$$;
create function nex_private.review_login(decision text,sid uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); here uuid:=(auth.jwt()->>'session_id')::uuid;
begin
 if me is null or here is null or not nex_private.mfa_satisfied() then raise exception 'inactive session' using errcode='42501';end if;
 if decision='confirm' then
   insert into nex_private.approved_sessions(id) select id from auth.sessions where user_id=me and id=sid on conflict do nothing;
 elsif decision='end' then
   delete from auth.sessions where user_id=me and id=sid;
   if found and sid=here then return jsonb_build_object('signedOut',true);end if;
 elsif decision is distinct from 'list' then raise exception 'invalid decision';
 end if;
 return jsonb_build_object('sessions',coalesce((
  select jsonb_agg(jsonb_build_object('sid',s.id,'started',s.created_at,'here',s.id=here,
    'agent',left(s.user_agent,350),'confirmed',a.id is not null) order by s.created_at desc)
   from auth.sessions s left join nex_private.approved_sessions a on a.id=s.id
   where s.user_id=me and (s.not_after is null or s.not_after>now())
 ),'[]'::jsonb));
end $$;
revoke all on function nex_private.review_login(text,uuid) from public,anon;
grant execute on function nex_private.review_login(text,uuid) to authenticated;
create function public.nex_devices(decision text default 'list',sid uuid default null)
 returns jsonb language sql security invoker set search_path='' as $$select nex_private.review_login(decision,sid)$$;
revoke all on function public.nex_devices(text,uuid) from public,anon;
grant execute on function public.nex_devices(text,uuid) to authenticated;
-- Notes and references. No new grants to the source message or its attachments.
create table public.nex_saved (
 id uuid primary key default gen_random_uuid(), actor uuid not null default auth.uid() references public.nex_profiles(id) on delete cascade,
 dm uuid references public.nex_messages(id) on delete cascade,
 room_message uuid references public.nex_room_messages(id) on delete cascade,
 note text check(length(btrim(note)) between 1 and 4000), created_at timestamptz not null default now(),
 check(num_nonnulls(dm,room_message,note)=1), unique(actor,dm),unique(actor,room_message)
);
create index saved_time on public.nex_saved(actor,created_at desc);
create index saved_dm on public.nex_saved(dm);
create index saved_room on public.nex_saved(room_message);
alter table public.nex_saved enable row level security;
revoke all on public.nex_saved from public,anon,authenticated;
grant select,insert(dm,room_message,note),delete on public.nex_saved to authenticated;
create policy read_saved on public.nex_saved for select to authenticated using(actor=(select auth.uid()) and (select nex_private.mfa_satisfied()));
create policy add_saved on public.nex_saved for insert to authenticated with check(actor=(select auth.uid()) and (select nex_private.mfa_satisfied()) and
 (note is not null or exists(select from public.nex_messages t where t.id=dm) or exists(select from public.nex_room_messages t where t.id=room_message)));
create policy remove_saved on public.nex_saved for delete to authenticated using(actor=(select auth.uid()) and (select nex_private.mfa_satisfied()));
notify pgrst,'reload schema';
