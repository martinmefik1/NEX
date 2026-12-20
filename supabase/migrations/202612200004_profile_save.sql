-- Phone visibility and the rest of the profile must commit together.
-- The caller keeps all normal RLS restrictions and column grants.
create or replace function public.nex_save_profile(details jsonb,
 contact_number text default null, show_contact boolean default false)
returns void language plpgsql security invoker set search_path='' as $$
begin
 update public.nex_profiles p
 set display_name=details->>'display_name', username=details->>'username',
     status_text=details->>'status_text', bio=details->>'bio',
     profile_color=details->>'profile_color', city=details->>'city',
     occupation=details->>'occupation', website=details->>'website',
     avatar_url=coalesce(details->>'avatar_url',p.avatar_url)
 where p.id=(select auth.uid());
 if not found then
   raise exception 'Profile not available' using errcode='42501';
 end if;
 if contact_number is not null then
   insert into public.nex_card_numbers(number_text,visible)
   values(contact_number,show_contact)
   on conflict(actor) do update
     set number_text=excluded.number_text,visible=excluded.visible;
 end if;
end
$$;
revoke all on function public.nex_save_profile(jsonb,text,boolean) from public,anon;
grant execute on function public.nex_save_profile(jsonb,text,boolean) to authenticated;
notify pgrst,'reload schema';
