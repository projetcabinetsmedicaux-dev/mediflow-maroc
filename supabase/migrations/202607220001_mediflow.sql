begin;
create table public.cabinets (
 id uuid primary key default gen_random_uuid(), name text not null, slug text not null unique check(slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug)<=80),
 specialty text not null check(specialty in ('Généraliste','Dentiste','Kinésithérapeute','Pédiatre')), city text not null, address text not null default '',
 photo text not null default '' check(photo='' or photo ~ '^https://'), primary_color text not null default '#1265d6' check(primary_color ~ '^#[0-9A-Fa-f]{6}$'),
 languages text not null default 'Arabe, Français', fee numeric(10,2) not null default 250 check(fee between 0 and 100000),
 starts time not null default '09:00', ends time not null default '17:00', days integer[] not null default '{1,2,3,4,5,6}',
 subscription text not null default 'trial' check(subscription in ('trial','active','suspended')), expires_on date default ((now() at time zone 'Africa/Casablanca')::date+14),
 check(starts<ends and extract(epoch from starts)::int%1800=0 and extract(epoch from ends)::int%1800=0),
 check(cardinality(days)>0 and days <@ array[0,1,2,3,4,5,6])
);
create table public.profiles (
 id uuid primary key references auth.users on delete cascade, cabinet_id uuid references public.cabinets,
 role text not null check(role in ('doctor','secretary','super_admin')), check((role='super_admin')=(cabinet_id is null))
);
create table public.patients (
 id uuid primary key default gen_random_uuid(), cabinet_id uuid not null references public.cabinets,
 name text not null check(length(btrim(name)) between 2 and 120), phone text not null check(phone ~ '^\+212[67][0-9]{8}$'),
 insurance text not null default 'Aucune' check(insurance in ('Aucune','CNOPS','CNSS','AMO','Privée')),
 cin text not null default '', allergies text not null default '', history text not null default '', notes text not null default '',
 sessions int not null default 0, package_total int not null default 10, consent_at timestamptz,
 check(sessions between 0 and package_total and package_total between 1 and 1000), unique(cabinet_id,id)
);
create table public.appointments (
 id uuid primary key default gen_random_uuid(), cabinet_id uuid not null references public.cabinets, patient_id uuid,
 date date not null, time time not null check(time<'24:00' and mod(extract(epoch from time),1800)=0), reason text not null check(length(btrim(reason)) between 1 and 120),
 status int not null default 0 check(status between 0 and 4), amount numeric(10,2) not null check(amount between 0 and 100000),
 payment text check(payment in ('Espèces','Chèque','Carte','Mutuelle')), ticket int not null, blocked boolean not null default false,
 foreign key(cabinet_id,patient_id) references public.patients(cabinet_id,id) on delete set null (patient_id),
 unique(cabinet_id,date,time), check((status=3)=(payment is not null)), check((blocked and ticket=0 and patient_id is null and status=0) or (not blocked and ticket>0))
);
create unique index appointment_tickets on public.appointments(cabinet_id,date,ticket) where not blocked;
create index appointments_patient on public.appointments(cabinet_id,patient_id);
create table public.audit_logs (
 id uuid primary key default gen_random_uuid(), cabinet_id uuid not null references public.cabinets,
 patient_id uuid not null, actor_id uuid, action text not null check(action in ('INSERT','UPDATE','DELETE')), created_at timestamptz not null default now()
);
create index audit_recent on public.audit_logs(cabinet_id,created_at desc);

create schema if not exists mediflow_private;
revoke all on schema mediflow_private from public;
grant usage on schema mediflow_private to authenticated;
create function mediflow_private.admin() returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.profiles where id=auth.uid() and role='super_admin')
$$;
create function mediflow_private.staff(p_cabinet uuid,p_doctor boolean default false) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.profiles p join public.cabinets c on c.id=p.cabinet_id
 where p.id=auth.uid() and c.id=p_cabinet and (not p_doctor or p.role='doctor') and c.subscription<>'suspended'
 and (c.expires_on is null or c.expires_on >= (now() at time zone 'Africa/Casablanca')::date))
$$;
create function mediflow_private.audit_patient() returns trigger language plpgsql security definer set search_path='' as $$
 begin
 insert into public.audit_logs(cabinet_id,patient_id,actor_id,action)
 values(coalesce(new.cabinet_id,old.cabinet_id),coalesce(new.id,old.id),auth.uid(),tg_op);
 return null;
 end;
$$;
create trigger audit_patient_changes after insert or update or delete on public.patients for each row execute function mediflow_private.audit_patient();
revoke execute on all functions in schema mediflow_private from public;
grant execute on function mediflow_private.staff(uuid,boolean),mediflow_private.admin() to authenticated;

alter table public.cabinets enable row level security;
alter table public.profiles enable row level security;
alter table public.patients enable row level security;
alter table public.appointments enable row level security;
alter table public.audit_logs enable row level security;
revoke all on public.cabinets,public.profiles,public.patients,public.appointments,public.audit_logs from anon,authenticated;
grant select on public.cabinets,public.profiles,public.patients,public.appointments,public.audit_logs to authenticated;
grant update(name,slug,specialty,city,address,photo,primary_color,languages,fee,starts,ends,days) on public.cabinets to authenticated;
grant insert(cabinet_id,name,phone,insurance,cin,allergies,history,notes,sessions,package_total) on public.patients to authenticated;
grant update(name,phone,insurance,cin,allergies,history,notes,sessions,package_total),delete on public.patients to authenticated;
grant update(status,amount,payment),delete on public.appointments to authenticated;
create policy profile_self on public.profiles for select to authenticated using(id=(select auth.uid()));
create policy cabinet_read on public.cabinets for select to authenticated using(mediflow_private.staff(id) or (select mediflow_private.admin()));
create policy cabinet_edit on public.cabinets for update to authenticated using(mediflow_private.staff(id,true)) with check(mediflow_private.staff(id,true));
create policy patient_read on public.patients for select to authenticated using(mediflow_private.staff(cabinet_id));
create policy patient_create on public.patients for insert to authenticated with check(mediflow_private.staff(cabinet_id));
create policy patient_edit on public.patients for update to authenticated using(mediflow_private.staff(cabinet_id)) with check(mediflow_private.staff(cabinet_id));
create policy patient_remove on public.patients for delete to authenticated using(mediflow_private.staff(cabinet_id,true));
create policy appointment_read on public.appointments for select to authenticated using(mediflow_private.staff(cabinet_id));
create policy appointment_edit on public.appointments for update to authenticated using(not blocked and mediflow_private.staff(cabinet_id)) with check(not blocked and mediflow_private.staff(cabinet_id));
create policy block_remove on public.appointments for delete to authenticated using(blocked and mediflow_private.staff(cabinet_id));
create policy audit_read on public.audit_logs for select to authenticated using(mediflow_private.staff(cabinet_id,true));

create function mediflow_private.public_open(p_slug text) returns public.cabinets language sql stable set search_path='' as $$
 select c from public.cabinets c where c.slug=p_slug and c.subscription<>'suspended'
 and (c.expires_on is null or c.expires_on >= (now() at time zone 'Africa/Casablanca')::date)
$$;
create function public.public_cabinet(p_slug text) returns jsonb language sql stable security definer set search_path='' as $$
 select case when c.id is not null then to_jsonb(c)-'id'-'subscription'-'expires_on' end from mediflow_private.public_open(p_slug) c
$$;
create function public.public_slots(p_slug text,p_date date) returns text[] language sql stable security definer set search_path='' as $$
 select coalesce(array_agg(to_char(p_date+t.slot,'HH24:MI') order by t.slot),'{}') from mediflow_private.public_open(p_slug) c
 cross join lateral generate_series(p_date+c.starts,p_date+c.ends-interval '30 min',interval '30 min') s(v)
 cross join lateral (select s.v::time slot) t
 where extract(dow from p_date)::int=any(c.days) and s.v > now() at time zone 'Africa/Casablanca'
 and p_date <= (now() at time zone 'Africa/Casablanca')::date+90
 and not exists(select 1 from public.appointments a where a.cabinet_id=c.id and a.date=p_date and a.time=t.slot)
$$;
create function public.public_queue(p_slug text) returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('ticket',coalesce(min(a.ticket) filter(where a.status=2),0),'waiting',count(*) filter(where a.status=1))
 from mediflow_private.public_open(p_slug) c join public.appointments a on c.id=a.cabinet_id
 where a.date=(now() at time zone 'Africa/Casablanca')::date and not a.blocked
$$;
create function public.book_appointment(p_slug text,p_date date,p_time time,p_reason text,p_name text,p_phone text,p_insurance text,p_consent boolean)
 returns integer language plpgsql security definer set search_path='' as $$
 declare c public.cabinets; pid uuid; number int; motif text;
 begin
 select * into c from mediflow_private.public_open(p_slug);
 if c.id is null or p_consent is distinct from true or p_date is null or p_time is null or mod(extract(epoch from p_time),1800)<>0 then raise exception 'Invalid booking'; end if;
 -- Serialize allocation per cabinet/day; the unique constraints also cover concurrent inserts.
 perform pg_advisory_xact_lock(hashtext(c.id::text),p_date-date '2000-01-01');
 if not (to_char(p_date+p_time,'HH24:MI')=any(public.public_slots(p_slug,p_date))) then raise exception 'Unavailable'; end if;
 motif:=case c.specialty when 'Dentiste' then 'Bilan dentaire' when 'Kinésithérapeute' then 'Bilan de kinésithérapie' when 'Pédiatre' then 'Consultation pédiatrique' else 'Consultation générale' end;
 if p_reason is null or p_reason not in (motif,'Consultation de suivi','Première consultation') then raise exception 'Invalid reason'; end if;
 if exists(select 1 from public.appointments a join public.patients p on p.id=a.patient_id where a.cabinet_id=c.id and a.date=p_date and p.phone=p_phone) then raise exception 'Existing reservation'; end if;
 insert into public.patients(cabinet_id,name,phone,insurance,consent_at) values(c.id,btrim(p_name),p_phone,p_insurance,now()) returning id into pid;
 select coalesce(max(ticket),0)+1 into number from public.appointments where cabinet_id=c.id and date=p_date;
 insert into public.appointments(cabinet_id,patient_id,date,time,reason,amount,ticket) values(c.id,pid,p_date,p_time,p_reason,c.fee,number);
 return number;
 end;
$$;
create function public.staff_schedule(p_date date,p_time time,p_patient uuid,p_name text,p_phone text,p_reason text,p_amount numeric,p_blocked boolean)
 returns integer language plpgsql security definer set search_path='' as $$
 declare cid uuid; pid uuid:=p_patient; number int:=0;
 begin
 select cabinet_id into cid from public.profiles where id=auth.uid();
 if not mediflow_private.staff(cid) or p_date is null then raise exception 'Forbidden'; end if;
 perform pg_advisory_xact_lock(hashtext(cid::text),p_date-date '2000-01-01');
 if p_blocked then pid:=null;
 else
   if pid is null then insert into public.patients(cabinet_id,name,phone) values(cid,btrim(p_name),p_phone) returning id into pid; end if;
   select coalesce(max(ticket),0)+1 into number from public.appointments where cabinet_id=cid and date=p_date;
 end if;
 insert into public.appointments(cabinet_id,patient_id,date,time,reason,amount,ticket,blocked)
 values(cid,pid,p_date,p_time,p_reason,case when p_blocked then 0 else p_amount end,number,p_blocked);
 return number;
 end;
$$;
create function public.set_cabinet_subscription(p_id uuid,p_status text) returns void language plpgsql security definer set search_path='' as $$
 begin
 if not mediflow_private.admin() or p_status is null or p_status not in ('active','suspended') then raise exception 'Forbidden'; end if;
 update public.cabinets set subscription=p_status where id=p_id;
 end;
$$;
create function public.provision_cabinet(p_user uuid,p_name text,p_slug text,p_specialty text,p_city text,p_expiry date)
 returns uuid language plpgsql security invoker set search_path='' as $$
 declare cid uuid;
 begin
 insert into public.cabinets(name,slug,specialty,city,expires_on) values(p_name,p_slug,p_specialty,p_city,p_expiry) returning id into cid;
 insert into public.profiles(id,cabinet_id,role) values(p_user,cid,'doctor');
 return cid;
 end;
$$;
grant select,insert on public.cabinets,public.profiles to service_role;
revoke execute on function public.public_cabinet(text),public.public_slots(text,date),public.public_queue(text),public.book_appointment(text,date,time,text,text,text,text,boolean),public.staff_schedule(date,time,uuid,text,text,text,numeric,boolean),public.set_cabinet_subscription(uuid,text),public.provision_cabinet(uuid,text,text,text,text,date) from public,anon,authenticated;
grant execute on function public.public_cabinet(text),public.public_slots(text,date),public.public_queue(text),public.book_appointment(text,date,time,text,text,text,text,boolean) to anon,authenticated;
grant execute on function public.staff_schedule(date,time,uuid,text,text,text,numeric,boolean),public.set_cabinet_subscription(uuid,text) to authenticated;
grant execute on function public.provision_cabinet(uuid,text,text,text,text,date) to service_role;
commit;
