-- Fetch last messages with their display profiles in one RLS-protected read.
create view public.nex_conversations with (security_invoker=true) as
 select m.*,jsonb_build_object(
   'id',p.id,'username',p.username,'display_name',p.display_name,'is_official',p.is_official,
   'bio',p.bio,'status_text',p.status_text,'profile_color',p.profile_color,'avatar_url',p.avatar_url,
   'city',p.city,'occupation',p.occupation,'website',p.website) as person
 from public.nex_dm_inbox m join public.nex_profiles p on p.id=m.contact;
revoke all on public.nex_conversations from public,anon,authenticated;
grant select on public.nex_conversations to authenticated;
notify pgrst,'reload schema';
