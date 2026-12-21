-- Short-lived meeting state. No microphone or camera payloads are written to Postgres.
create table nex_private.meeting (
 id uuid primary key, creator uuid not null references public.nex_profiles(id) on delete cascade,
 video boolean not null, created_at timestamptz not null default now(), rev bigint not null default 0
);
create index meeting_starts on nex_private.meeting(creator,created_at);
create table nex_private.seat (
 room uuid references nex_private.meeting(id) on delete cascade,
 person uuid references public.nex_profiles(id) on delete cascade, device uuid,
 state text not null check(state in ('joined','ringing','declined','left','missed')),
 expires timestamptz not null, primary key(room,person)
);
create index seat_person on nex_private.seat(person,expires);
create table nex_private.link (
 id uuid primary key default gen_random_uuid(), room uuid not null references nex_private.meeting(id) on delete cascade,
 a uuid not null, b uuid not null, offer text, answer text,
 ia jsonb not null default '[]', ib jsonb not null default '[]',
 via boolean not null default false, secret text not null default encode(extensions.gen_random_bytes(32),'base64'),
 unique(room,a,b), check(a<b)
);
alter table nex_private.meeting enable row level security;
alter table nex_private.seat enable row level security;
alter table nex_private.link enable row level security;
revoke all on nex_private.meeting,nex_private.seat,nex_private.link from public, anon, authenticated;

-- An opaque wake-up signal for each participant. An invitation cannot read the media keys.
create table public.nex_call_events (
 actor uuid primary key references public.nex_profiles(id) on delete cascade,
 stamp timestamptz not null default clock_timestamp()
);
alter table public.nex_call_events enable row level security;
revoke all on public.nex_call_events from public,anon,authenticated;
grant select on public.nex_call_events to authenticated;
create policy my_call_events on public.nex_call_events for select to authenticated
 using (actor=(select auth.uid()) and (select nex_private.mfa_satisfied()));
alter publication supabase_realtime add table public.nex_call_events;

create function nex_private.can_stream(channel text)
returns boolean language sql stable security definer set search_path='' as $$
 select (select nex_private.mfa_satisfied()) and exists(
 select from nex_private.link l join nex_private.seat s on s.room=l.room
 where s.person=(select auth.uid()) and s.state='joined' and s.expires>now()
 and s.person in (l.a,l.b) and l.via and 'nex-call-'||l.id::text=channel)
$$;
revoke all on function nex_private.can_stream(text) from public,anon;
grant execute on function nex_private.can_stream(text) to authenticated;
create policy nex_stream_receive on realtime.messages for select to authenticated
 using (extension='broadcast' and (select nex_private.can_stream((select realtime.topic()))));
create policy nex_stream_send on realtime.messages for insert to authenticated
 with check (extension='broadcast' and (select nex_private.can_stream((select realtime.topic()))));

create function nex_private.meet(op text,rid uuid,device_id uuid,other_id uuid,packet jsonb,known bigint)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 me uuid:=auth.uid(); m nex_private.meeting; mine nex_private.seat; e nex_private.link;
 changed boolean:=false; now_at timestamptz:=clock_timestamp(); reason text:='ended';
begin
 if me is null or not nex_private.mfa_satisfied() or device_id is null or op is null or
    length(packet::text)>70000 then raise exception 'not permitted'; end if;
 if op='incoming' then
   select room into rid from nex_private.seat where person=me and state='ringing' and expires>now_at order by expires limit 1;
   if rid is null then return null; end if;
 end if;
 if op='start' then
   perform pg_advisory_xact_lock(hashtextextended(me::text,937));
   if (select count(*) from nex_private.meeting where creator=me and created_at>now_at-interval '60 seconds')>=10 then raise exception 'rate limit';end if;
   if exists(select from nex_private.seat where person=me and expires>now_at and state='joined') then raise exception 'already active';end if;
   insert into nex_private.meeting(id,creator,video) values(rid,me,(packet->>'video')::boolean);
   insert into nex_private.seat values(rid,me,device_id,'joined',now_at+interval '80 seconds');
 end if;
 select * into m from nex_private.meeting where id=rid for update;
 if not found then return jsonb_build_object('end','ended');end if;
 select * into mine from nex_private.seat where room=rid and person=me;
 if not found then raise exception 'not a member';end if;
 if mine.state='joined' and mine.device is distinct from device_id then return jsonb_build_object('end','answered');end if;
 if mine.state not in ('ringing','joined') or mine.expires<=now_at then return jsonb_build_object('end','ended');end if;
 if mine.state='ringing' and op not in ('incoming','read','accept','leave') then raise exception 'not accepted';end if;
 update nex_private.seat set state=case when state='ringing' then 'missed' else 'left' end
 where room=rid and state in ('ringing','joined') and expires<=now_at;
 changed:=found;
 if op in ('start','invite') then
   if other_id is null or other_id=me or exists(select from nex_private.seat where room=rid and person=other_id) then raise exception 'already invited';end if;
   if (select count(*) from nex_private.seat where room=rid and state in ('joined','ringing'))>=4 or
      (select count(*) from nex_private.seat where room=rid)>=10 then raise exception 'room full';end if;
   if exists(select from nex_private.seat where person=other_id and state in ('joined','ringing') and expires>now_at) then raise exception 'busy';end if;
   insert into nex_private.seat values(rid,other_id,null,'ringing',now_at+interval '50 seconds');
   changed:=true;
 elsif op='accept' and mine.state='ringing' then
   perform pg_advisory_xact_lock(hashtextextended(me::text,937));
   if exists(select from nex_private.seat where person=me and state='joined' and expires>now_at) then raise exception 'already active';end if;
   insert into nex_private.link(room,a,b)
    select rid,least(me,person),greatest(me,person) from nex_private.seat where room=rid and state='joined';
   update nex_private.seat set state='joined',device=device_id,expires=now_at+interval '80 seconds' where room=rid and person=me;
   changed:=true;
 elsif op='leave' then
   update nex_private.seat set state=case when state='ringing' then 'declined' else 'left' end, expires=now_at where room=rid and person=me;
   changed:=true;
 elsif op in ('offer','answer','ice','relay') then
   select * into e from nex_private.link where room=rid and least(me,other_id)=a and greatest(me,other_id)=b;
   if not found or other_id is null or me not in (e.a,e.b) then raise exception 'invalid edge';end if;
   if op='offer' and me=e.a and e.offer is null and packet->>'sdp' like 'v=0%' then
    update nex_private.link set offer=packet->>'sdp' where id=e.id;
   elsif op='answer' and me=e.b and e.offer is not null and e.answer is null and packet->>'sdp' like 'v=0%' then
    update nex_private.link set answer=packet->>'sdp' where id=e.id;
   elsif op='ice' and jsonb_typeof(packet)='array' and jsonb_array_length(packet) between 1 and 32
     and length(packet::text)<24576 and jsonb_array_length(case when me=e.a then e.ia else e.ib end)<60 then
    if me=e.a then update nex_private.link set ia=ia||packet where id=e.id;
    else update nex_private.link set ib=ib||packet where id=e.id; end if;
   elsif op='relay' then
    update nex_private.link set via=true where id=e.id and not via;
   else raise exception 'invalid signal'; end if;
   changed:=found;
 elsif op not in ('read','incoming','accept') then raise exception 'bad request';
 end if;
 if mine.state='joined' and op<>'leave' then
  update nex_private.seat set expires=now_at+interval '80 seconds' where room=rid and person=me and expires<now_at+interval '62 seconds';
 end if;
 if changed then
   if (select count(*) from nex_private.seat where room=rid and state in ('joined','ringing'))<2 or
      not exists(select from nex_private.seat where room=rid and state='joined') then
     update nex_private.seat set state='left',expires=now_at where room=rid and state in ('joined','ringing');
   end if;
   delete from nex_private.link l where room=rid and exists(select from nex_private.seat s where s.room=rid and s.person in(l.a,l.b) and s.state<>'joined');
   update nex_private.meeting set rev=rev+1 where id=rid returning rev into m.rev;
   insert into public.nex_call_events(actor) select person from nex_private.seat where room=rid order by person
   on conflict(actor) do update set stamp=clock_timestamp();
 end if;
 if not exists(select from nex_private.seat where room=rid and person=me and state in ('joined','ringing')) then
  select coalesce((select state from nex_private.seat where room=rid and person<>me and state in ('declined','missed') limit 1),'ended') into reason;
  return jsonb_build_object('end',reason);
 end if;
 if op='read' and known=m.rev then return jsonb_build_object('rev',known);end if;
 if mine.state='ringing' and op<>'accept' then
   return jsonb_build_object('room',rid,'video',m.video,'rev',m.rev,'inviter',m.creator,'ring',true,
    'remaining',floor(1000*extract(epoch from mine.expires-now_at)));
 end if;
 return jsonb_build_object('room',rid,'video',m.video,'rev',m.rev,
   'people',(select jsonb_agg(jsonb_build_object('id',s.person,'name',p.display_name,'state',s.state) order by s.person)
     from nex_private.seat s join public.nex_profiles p on p.id=s.person where room=rid and s.state in ('joined','ringing')),
   'links',coalesce((select jsonb_agg(jsonb_build_object('id',l.id,'a',l.a,'b',l.b,'offer',l.offer,'answer',l.answer,'via',l.via,
    'ice',case when l.a=me then l.ib else l.ia end,'key',case when l.via then l.secret end))
     from nex_private.link l where l.room=rid and me in(l.a,l.b)),'[]'::jsonb));
end $$;
revoke all on function nex_private.meet(text,uuid,uuid,uuid,jsonb,bigint) from public,anon;
grant execute on function nex_private.meet(text,uuid,uuid,uuid,jsonb,bigint) to authenticated;
create function public.nex_rtc(op text, rid uuid, device_id uuid, other_id uuid default null, packet jsonb default '{}', known bigint default -1)
returns jsonb language sql security invoker set search_path='' as $$
 select nex_private.meet(op,rid,device_id,other_id,packet,known)
$$;
revoke all on function public.nex_rtc(text,uuid,uuid,uuid,jsonb,bigint) from public,anon;
grant execute on function public.nex_rtc(text,uuid,uuid,uuid,jsonb,bigint) to authenticated;
select cron.schedule('nex-expire-meetings','* * * * *',$clean$
 delete from nex_private.meeting m where m.created_at<now()-interval '8 hours' or
 (m.created_at<now()-interval '2 minutes' and not exists(select from nex_private.seat s where s.room=m.id and s.state='joined' and s.expires>now()));
 delete from public.nex_call_events where stamp<now()-interval '1 day';
$clean$);
notify pgrst,'reload schema';
