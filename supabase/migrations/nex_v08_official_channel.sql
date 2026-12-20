-- NEX 0.8: official-channel publishing is a separately assigned server-side privilege.
begin;
alter table public.nex_profiles
  add column if not exists can_publish_official boolean not null default false;
grant select(can_publish_official) on public.nex_profiles to authenticated;
-- Clients cannot grant badges or publisher rights to themselves.
revoke insert(can_publish_official), update(can_publish_official) on public.nex_profiles from anon, authenticated;
create table public.nex_official_posts (
  id bigint generated always as identity primary key,
  author_id uuid default auth.uid() references public.nex_profiles(id) on delete set null,
  title text not null default '' check (char_length(title) <= 120),
  body text not null check (char_length(btrim(body)) between 1 and 8000),
  art boolean not null default false,
  created_at timestamptz not null default now()
);
create index nex_official_posts_created_idx on public.nex_official_posts(created_at desc,id desc);
alter table public.nex_official_posts enable row level security;
revoke all on public.nex_official_posts from public, anon, authenticated;
grant select, delete on public.nex_official_posts to authenticated;
grant insert(title,body), update(title,body) on public.nex_official_posts to authenticated;
grant usage on sequence public.nex_official_posts_id_seq to authenticated;
create policy official_posts_read on public.nex_official_posts for select to authenticated
using ((select nex_private.has_profile()) and (select nex_private.mfa_satisfied()));
create policy official_posts_insert on public.nex_official_posts for insert to authenticated
with check (
  author_id = (select auth.uid()) and (select nex_private.mfa_satisfied())
  and exists (select 1 from public.nex_profiles p where p.id = (select auth.uid()) and p.is_official and p.can_publish_official)
);
create policy official_posts_update on public.nex_official_posts for update to authenticated
using ((select nex_private.mfa_satisfied()) and exists (select 1 from public.nex_profiles p where p.id = (select auth.uid()) and p.is_official and p.can_publish_official))
with check ((select nex_private.mfa_satisfied()) and exists (select 1 from public.nex_profiles p where p.id = (select auth.uid()) and p.is_official and p.can_publish_official));
create policy official_posts_delete on public.nex_official_posts for delete to authenticated
using ((select nex_private.mfa_satisfied()) and exists (select 1 from public.nex_profiles p where p.id = (select auth.uid()) and p.is_official and p.can_publish_official));
insert into public.nex_official_posts(author_id,title,body,art,created_at)
values (null,'Добро пожаловать в NEX',E'Мы начинаем разработку собственного мессенджера. Здесь будут выходить новости проекта, информация об обновлениях и новые возможности.\n\nСпасибо, что вы с нами с самого начала.',true,'2026-12-17T12:00:00Z');
alter publication supabase_realtime add table public.nex_official_posts;
commit;
