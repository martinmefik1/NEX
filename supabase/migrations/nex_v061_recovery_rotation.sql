begin;
create function public.nex_replace_codes(p_user uuid,p_digests text[])
returns boolean language plpgsql security invoker set search_path=''
as $$
begin
 if cardinality(p_digests)<>3 then raise exception 'three codes required'; end if;
 perform pg_advisory_xact_lock(hashtextextended(p_user::text,0));
 delete from public.nex_recovery_codes where user_id=p_user;
 insert into public.nex_recovery_codes(user_id,digest) select p_user,unnest(p_digests);
 return true;
end $$;
revoke all on function public.nex_replace_codes(uuid,text[]) from public,anon,authenticated;
grant execute on function public.nex_replace_codes(uuid,text[]) to service_role;
commit;
