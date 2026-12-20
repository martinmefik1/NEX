alter table public.nex_profiles
  add column if not exists avatar_url text not null default '' check (avatar_url = '' or (length(avatar_url) <= 70000 and avatar_url ~ '^data:image/jpeg;base64,[A-Za-z0-9+/]+={0,2}$')),
  add column if not exists status_text text not null default '' check (length(status_text) <= 60),
  add column if not exists profile_color text not null default 'violet' check (profile_color in ('violet','blue','teal','rose','amber','slate'));
grant select(avatar_url,status_text,profile_color), insert(avatar_url,status_text,profile_color), update(avatar_url,status_text,profile_color) on public.nex_profiles to authenticated;
create table if not exists public.nex_contact_phones (
  user_id uuid primary key references auth.users(id) on delete cascade,
  phone text not null unique check (phone ~ '^[1-9][0-9]{7,14}$'),
  confirmed_at timestamptz not null default now()
);
alter table public.nex_contact_phones enable row level security;
revoke all on public.nex_contact_phones from public, anon, authenticated;
grant select,insert,update,delete on public.nex_contact_phones to service_role;
create or replace function public.nex_match_contacts(p_viewer uuid,p_phones text[])
returns table(id uuid,username text,display_name text,is_official boolean,bio text,status_text text,profile_color text,avatar_url text)
language sql stable security definer set search_path = ''
as $$
select p.id,p.username,p.display_name,p.is_official,p.bio,p.status_text,p.profile_color,p.avatar_url
from public.nex_contact_phones c join auth.users u on u.id=c.user_id
join public.nex_profiles p on p.id=c.user_id
where c.phone=any(p_phones) and c.user_id<>p_viewer and u.phone_confirmed_at is not null
and regexp_replace(u.phone,'[^0-9]','','g')=c.phone and cardinality(p_phones)<=30;
$$;
revoke all on function public.nex_match_contacts(uuid,text[]) from public,anon,authenticated;
grant execute on function public.nex_match_contacts(uuid,text[]) to service_role;
