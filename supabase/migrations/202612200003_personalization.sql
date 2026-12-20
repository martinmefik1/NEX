-- NEX 0.11. Profile colours, optional contact details and private video storage.
alter table public.nex_profiles
 drop constraint nex_profiles_profile_color_check,
 add constraint nex_profiles_profile_color_check check (
   profile_color in ('violet','blue','teal','rose','amber','slate','coral','lime','plum') or profile_color ~ '^#[0-9a-f]{6}$'),
 add column city text not null default '' check (length(city)<=60),
 add column occupation text not null default '' check (length(occupation)<=80),
 add column website text not null default '' check (website='' or (length(website)<=240 and website like 'https://%'));
grant select(city,occupation,website),update(city,occupation,website),insert(city,occupation,website)
 on public.nex_profiles to authenticated;

-- Optional self-reported contact number. Never used for identity or authentication.
-- No copies in message bodies, URLs, profile records or public realtime events.
create table public.nex_card_numbers (
  actor uuid primary key default auth.uid() references public.nex_profiles(id) on delete cascade,
  number_text text not null default '' check (number_text='' or number_text ~ '^\+[1-9][0-9]{7,14}$'),
  visible boolean not null default false,
  constraint nonempty_when_visible check (not visible or number_text<>'')
);
alter table public.nex_card_numbers enable row level security;
revoke all on public.nex_card_numbers from public,anon,authenticated;
grant select,insert(number_text,visible),update(number_text,visible) on public.nex_card_numbers to authenticated;
create policy read_card on public.nex_card_numbers for select to authenticated using (
 (select nex_private.has_profile()) and (select nex_private.mfa_satisfied()) and (actor=(select auth.uid()) or visible));
create policy create_card on public.nex_card_numbers for insert to authenticated with check (
 actor=(select auth.uid()) and (select nex_private.has_profile()) and (select nex_private.mfa_satisfied()));
create policy edit_card on public.nex_card_numbers for update to authenticated using (
 actor=(select auth.uid()) and (select nex_private.mfa_satisfied())) with check (
 actor=(select auth.uid()) and (select nex_private.mfa_satisfied()));

alter table public.nex_feed add column clip uuid,
 drop constraint nex_feed_check,
 add constraint content_required check (length(btrim(body))>0 or photo is not null or clip is not null),
 add constraint clips_are_stories check (clip is null or story);
grant select(clip),insert(clip) on public.nex_feed to authenticated;
create unique index nex_feed_clip on public.nex_feed(author,clip) where clip is not null;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values ('nex-stories','nex-stories',false,52428800,array['video/mp4','video/webm']);
create policy nex_story_upload on storage.objects for insert to authenticated with check (
 bucket_id='nex-stories' and (select nex_private.mfa_satisfied()) and (select nex_private.has_profile())
 and name ~ ('^'||(select auth.uid())::text||'/[a-f0-9-]{36}$'));
create policy nex_story_read on storage.objects for select to authenticated using (
 bucket_id='nex-stories' and (select nex_private.mfa_satisfied()) and (select nex_private.has_profile())
 and (owner_id=(select auth.uid())::text or exists (
   select 1 from public.nex_feed f where f.story and f.clip is not null
   and f.created_at>now()-interval '24 hours' and objects.name=(f.author::text||'/'||f.clip::text))));
create policy nex_story_remove on storage.objects for delete to authenticated using (
 bucket_id='nex-stories' and (select nex_private.mfa_satisfied()) and owner_id=(select auth.uid())::text);
notify pgrst,'reload schema';
