create or replace function nex_private.gallery_stamp() returns trigger language plpgsql set search_path='' as $$
declare f text;
begin
 if cardinality(new.gallery)>29 or (cardinality(new.gallery)>0 and new.photo is null) then raise exception 'album';end if;
 foreach f in array new.gallery loop
  if f is null or length(f)>480000 or f !~ '^data:image/jpeg;base64,[a-zA-Z0-9+/=]+$' then raise exception 'invalid picture';end if;
 end loop;
 if tg_op='UPDATE' and new.gallery is distinct from old.gallery and new.photo is not null then new.photo_version=gen_random_uuid();end if;
 return new;
end $$;
alter table public.nex_official_posts
 drop constraint nex_official_posts_body_check,
 add constraint nex_official_posts_body_check check(length(body)<=12000 and (length(trim(body))>0 or photo is not null));
