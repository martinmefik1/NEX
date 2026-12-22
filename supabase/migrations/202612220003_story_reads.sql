-- A read belongs only to its viewer. No public counters or lists of viewers.
create table public.nex_story_reads (
 actor uuid not null default auth.uid() references public.nex_profiles(id) on delete cascade,
 story_id uuid not null references public.nex_feed(id) on delete cascade,
 seen_at timestamptz not null default now(),
 primary key (actor,story_id)
);
create index nex_reads_story on public.nex_story_reads(story_id);
create index nex_reads_time on public.nex_story_reads(seen_at);
alter table public.nex_story_reads enable row level security;
revoke all on public.nex_story_reads from public,anon,authenticated;
grant select,insert(story_id) on public.nex_story_reads to authenticated;
create policy read_mine on public.nex_story_reads for select to authenticated using (
 actor=(select auth.uid()) and (select nex_private.mfa_satisfied())
);
create policy record_mine on public.nex_story_reads for insert to authenticated with check (
 actor=(select auth.uid()) and (select nex_private.mfa_satisfied()) and exists (
 select from public.nex_feed f where f.id=story_id and f.story and f.created_at>now()-interval '24 hours'
 ));
select cron.schedule('nex-expire-story-reads','32 * * * *',
 $purge$delete from public.nex_story_reads where seen_at < now()-interval '24 hours'$purge$);
notify pgrst,'reload schema';
