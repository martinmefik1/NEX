alter table public.nex_contact_phones add column if not exists visible boolean not null default true;
create or replace function public.nex_match_contacts(p_viewer uuid,p_phones text[])
returns table(id uuid,username text,display_name text,is_official boolean,bio text,status_text text,profile_color text,avatar_url text)
language sql stable security definer set search_path = ''
as $$
select p.id,p.username,p.display_name,p.is_official,p.bio,p.status_text,p.profile_color,p.avatar_url
from public.nex_contact_phones c join auth.users u on u.id=c.user_id
join public.nex_profiles p on p.id=c.user_id
where c.visible and c.phone=any(p_phones) and c.user_id<>p_viewer and u.phone_confirmed_at is not null
and regexp_replace(u.phone,'[^0-9]','','g')=c.phone and cardinality(p_phones)<=30;
$$;
revoke all on function public.nex_match_contacts(uuid,text[]) from public,anon,authenticated;
grant execute on function public.nex_match_contacts(uuid,text[]) to service_role;
