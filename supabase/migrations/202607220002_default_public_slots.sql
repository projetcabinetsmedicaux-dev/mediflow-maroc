begin;

-- Existing schedules are preserved. New cabinets start with no configured hours.
alter table public.cabinets
  alter column starts drop not null, alter column starts drop default,
  alter column ends drop not null, alter column ends drop default,
  add constraint cabinet_hours_pair check ((starts is null)=(ends is null));

alter table public.appointments drop constraint appointments_time_check,
  add column duration_minutes integer not null default 30,
  add constraint appointment_slot_grid check (
    duration_minutes in (20,30) and time<'24:00'
    and mod(extract(epoch from time), duration_minutes*60)=0
  );

-- Mixed 20- and 30-minute appointments (including staff blocks) must not overlap.
create function mediflow_private.prevent_slot_overlap() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  perform pg_advisory_xact_lock(hashtext(new.cabinet_id::text),new.date-date '2000-01-01');
  if exists (
    select 1 from public.appointments a
    where a.cabinet_id=new.cabinet_id and a.date=new.date and a.id<>new.id
      and a.date+a.time < new.date+new.time+make_interval(mins=>new.duration_minutes)
      and a.date+a.time+make_interval(mins=>a.duration_minutes) > new.date+new.time
  ) then raise exception 'Créneau déjà occupé.' using errcode='23P01';
  end if;
  return new;
end;
$$;
revoke all on function mediflow_private.prevent_slot_overlap() from public,anon,authenticated;
create trigger prevent_slot_overlap before insert or update of cabinet_id,date,time,duration_minutes
  on public.appointments for each row execute function mediflow_private.prevent_slot_overlap();

create or replace function public.public_slots(p_slug text,p_date date)
returns text[] language sql stable security definer set search_path='' as $$
  select coalesce(array_agg(to_char(s.start_at,'HH24:MI') order by s.start_at),'{}')
  from mediflow_private.public_open(p_slug) c
  cross join lateral (select case when c.starts is null then 20 else 30 end as duration,
    (now() at time zone 'Africa/Casablanca') as local_now) cfg
  cross join lateral generate_series(
    p_date+coalesce(c.starts,time '09:00'),
    p_date+coalesce(c.ends,time '18:00')-make_interval(mins=>cfg.duration),
    make_interval(mins=>cfg.duration)
  ) s(start_at)
  where s.start_at>cfg.local_now
    and p_date<=cfg.local_now::date+case when c.starts is null then 6 else 90 end
    and (c.starts is null or extract(dow from p_date)::int=any(c.days))
    and not exists (
      select 1 from public.appointments a
      where a.cabinet_id=c.id and a.date=p_date
        and a.date+a.time<s.start_at+make_interval(mins=>cfg.duration)
        and a.date+a.time+make_interval(mins=>a.duration_minutes)>s.start_at
    )
$$;

create or replace function public.book_appointment(p_slug text,p_date date,p_time time,p_reason text,p_name text,p_phone text,p_insurance text,p_consent boolean)
returns integer language plpgsql security definer set search_path='' as $$
declare c public.cabinets; pid uuid; number int; motif text; duration int;
begin
  select * into c from mediflow_private.public_open(p_slug);
  if c.id is null or p_consent is distinct from true or p_date is null or p_time is null then raise exception 'Invalid booking'; end if;
  duration:=case when c.starts is null then 20 else 30 end;
  if p_time>=time '24:00' or mod(extract(epoch from p_time),duration*60)<>0 then raise exception 'Invalid booking'; end if;
  perform pg_advisory_xact_lock(hashtext(c.id::text),p_date-date '2000-01-01');
  if not (to_char(p_date+p_time,'HH24:MI')=any(public.public_slots(p_slug,p_date))) then raise exception 'Unavailable'; end if;
  motif:=case c.specialty when 'Dentiste' then 'Bilan dentaire' when 'Kinésithérapeute' then 'Bilan de kinésithérapie' when 'Pédiatre' then 'Consultation pédiatrique' else 'Consultation générale' end;
  if p_reason is null or p_reason not in (motif,'Consultation de suivi','Première consultation') then raise exception 'Invalid reason'; end if;
  if exists(select 1 from public.appointments a join public.patients p on p.id=a.patient_id where a.cabinet_id=c.id and a.date=p_date and p.phone=p_phone) then raise exception 'Existing reservation'; end if;
  insert into public.patients(cabinet_id,name,phone,insurance,consent_at) values(c.id,btrim(p_name),p_phone,p_insurance,now()) returning id into pid;
  select coalesce(max(ticket),0)+1 into number from public.appointments where cabinet_id=c.id and date=p_date;
  insert into public.appointments(cabinet_id,patient_id,date,time,reason,amount,ticket,duration_minutes) values(c.id,pid,p_date,p_time,p_reason,c.fee,number,duration);
  return number;
end;
$$;

commit;
