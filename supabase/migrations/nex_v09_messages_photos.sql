grant delete on public.nex_messages,public.nex_room_messages to authenticated;
create policy delete_sent on public.nex_messages for delete to authenticated using (sender_id=(select auth.uid()) and (select nex_private.has_profile()));
create policy delete_sent_room on public.nex_room_messages for delete to authenticated using (sender_id=(select auth.uid()) and nex_private.room_member(room_id));
alter table public.nex_official_posts add column photo text check(photo is null or (length(photo)<=480000 and left(photo,23)='data:image/jpeg;base64,' and substring(photo from 24) !~ '[^a-zA-Z0-9+/=]')), add column photo_version uuid;
grant insert(photo),update(photo) on public.nex_official_posts to authenticated;
create function nex_private.post_photo_stamp() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 new.photo_version=case when new.photo is null then null else gen_random_uuid() end;
 return new;
end $$;
revoke all on function nex_private.post_photo_stamp() from public,anon,authenticated;
create trigger post_photo_stamp before insert or update of photo on public.nex_official_posts for each row execute function nex_private.post_photo_stamp();
alter table public.nex_official_posts drop constraint nex_official_posts_body_check, add constraint nex_official_posts_body_check check(length(body)<=8000 and (length(trim(body))>0 or photo is not null));
