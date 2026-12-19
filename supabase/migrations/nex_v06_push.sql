begin;
grant select on public.nex_profiles,public.nex_messages,public.nex_rooms,public.nex_room_members,public.nex_room_messages to service_role;
create extension if not exists pg_net;
revoke all on schema net from public,anon,authenticated;
revoke all on all tables in schema net from public,anon,authenticated;
revoke all on all functions in schema net from public,anon,authenticated;
create table public.nex_push_config(
 id boolean primary key default true check(id),
 hook_secret text not null default encode(extensions.gen_random_bytes(32),'hex'),
 vapid_public text,
 vapid_private text
);
insert into public.nex_push_config(id) values(true);
create table public.nex_push_subscriptions(
 endpoint text primary key check(char_length(endpoint)<=2000),
 user_id uuid not null references auth.users(id) on delete cascade,
 p256dh text not null, auth_key text not null,
 preview boolean not null default true,
 created_at timestamptz not null default now()
);
create index nex_push_sub_user_idx on public.nex_push_subscriptions(user_id);
alter table public.nex_push_config enable row level security;
alter table public.nex_push_subscriptions enable row level security;
revoke all on public.nex_push_config,public.nex_push_subscriptions from public,anon,authenticated;
grant select,insert,update,delete on public.nex_push_config,public.nex_push_subscriptions to service_role;

create function nex_private.queue_push()
returns trigger language plpgsql security definer set search_path=''
as $$
declare v_key text; v_kind text;
begin
 if tg_table_name='nex_messages' then
   v_kind:='dm';
   if not exists(select 1 from public.nex_push_subscriptions s where s.user_id=new.recipient_id) then return new; end if;
 else
   v_kind:='room';
   if not exists(select 1 from public.nex_room_members m join public.nex_push_subscriptions s on s.user_id=m.user_id where m.room_id=new.room_id and m.user_id<>new.sender_id) then return new; end if;
 end if;
 select hook_secret into v_key from public.nex_push_config where id;
 if v_key is null then return new; end if;
 perform net.http_post(
  url:='https://gngipfezkloewlwmpqer.supabase.co/functions/v1/nex-push',
  headers:=jsonb_build_object('Content-Type','application/json','x-nex-hook',v_key),
  body:=jsonb_build_object('action','deliver','kind',v_kind,'id',new.id),
  timeout_milliseconds:=10000
 );
 return new;
exception when others then
 -- A notification failure must never prevent sending a message.
 return new;
end $$;
revoke all on function nex_private.queue_push() from public,anon,authenticated;
create trigger nex_push_dm after insert on public.nex_messages for each row execute function nex_private.queue_push();
create trigger nex_push_room after insert on public.nex_room_messages for each row execute function nex_private.queue_push();
commit;
