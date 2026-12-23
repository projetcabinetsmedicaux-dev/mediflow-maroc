begin;

alter table public.cabinets add column if not exists phone text not null default '';
grant update(phone) on public.cabinets to authenticated;

create function public.public_directory(p_query text,p_city text)
returns table (slug text, name text, specialty text, city text, address text, photo text, fee numeric, phone text)
language sql stable security definer set search_path='' as $$
  select c.slug,c.name,c.specialty,c.city,c.address,c.photo,c.fee,c.phone
  from public.cabinets c
  where c.subscription<>'suspended'
    and (c.expires_on is null or c.expires_on >= (now() at time zone 'Africa/Casablanca')::date)
    and (coalesce(p_city,'')='' or lower(c.city)=lower(p_city))
    and (coalesce(p_query,'')=''
      or strpos(lower(c.name),lower(p_query))>0
      or strpos(lower(c.specialty),lower(p_query))>0)
  order by lower(c.name),c.slug
$$;
revoke execute on function public.public_directory(text,text) from public,anon,authenticated;
grant execute on function public.public_directory(text,text) to anon,authenticated;

-- Keep the previous signature callable during the Edge Function rollout.
create function public.provision_cabinet(p_user uuid,p_name text,p_slug text,p_specialty text,p_city text,p_expiry date,p_phone text)
returns uuid language plpgsql security invoker set search_path='' as $$
declare cid uuid;
begin
  if coalesce(p_phone,'')<>'' and p_phone !~ '^\+[1-9][0-9]{7,14}$' then
    raise exception 'Numéro de téléphone professionnel invalide.' using errcode='22023';
  end if;
  cid := public.provision_cabinet(p_user,p_name,p_slug,p_specialty,p_city,p_expiry);
  update public.cabinets set phone=coalesce(p_phone,'') where id=cid;
  return cid;
end;
$$;
grant update(phone) on public.cabinets to service_role;
revoke execute on function public.provision_cabinet(uuid,text,text,text,text,date,text) from public,anon,authenticated;
grant execute on function public.provision_cabinet(uuid,text,text,text,text,date,text) to service_role;

commit;
