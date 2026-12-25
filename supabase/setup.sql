-- =====================================================
--  SAJILO MOTO GARAGE – BOOKING SYSTEM DATABASE
--  Run this ONCE in Supabase: Dashboard → SQL Editor → New query → paste → Run.
--
--  What it creates:
--    staff              mechanics
--    roster             who works which day, from what time to what time
--    service_durations  how long each service takes
--    settings           default rules (instant confirm or owner approval)
--    day_rules          special days: festival = approval only, or closed
--    bookings           customer bookings
--    admins             emails allowed to use the admin page
--
--  Security idea: customers (the "anon" role) can NOT read or change any
--  table directly. They can only call 3 functions: day info, free slots and
--  book a slot. Those functions do the checks, so overbooking is impossible.
-- =====================================================


-- ---------- TABLES ----------

create table if not exists staff (
  id          bigint generated always as identity primary key,
  name        text not null check (length(trim(name)) between 1 and 60),
  active      boolean not null default true,
  created_at  timestamptz not null default now()
);

create table if not exists roster (
  id          bigint generated always as identity primary key,
  staff_id    bigint not null references staff(id) on delete cascade,
  work_date   date not null,
  start_time  time not null,
  end_time    time not null,
  check (end_time > start_time),
  unique (staff_id, work_date)          -- one shift per person per day
);

create table if not exists service_durations (
  service_name text primary key,
  minutes      int not null check (minutes between 15 and 600)
);

create table if not exists settings (
  id                  int primary key default 1 check (id = 1),   -- only one row
  default_mode        text not null default 'instant' check (default_mode in ('instant', 'approval')),
  slot_step_minutes   int not null default 30 check (slot_step_minutes in (15, 20, 30, 60)),
  max_days_ahead      int not null default 30 check (max_days_ahead between 1 and 180),
  min_notice_minutes  int not null default 60 check (min_notice_minutes between 0 and 1440)
);
insert into settings (id) values (1) on conflict do nothing;

create table if not exists day_rules (
  rule_date  date primary key,
  mode       text check (mode in ('instant', 'approval')),   -- empty = use the default
  closed     boolean not null default false,
  note       text check (length(note) <= 80)                 -- e.g. "Dashain"
);

create table if not exists bookings (
  id             bigint generated always as identity primary key,
  ref            text not null unique default upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6)),
  customer_name  text not null check (length(trim(customer_name)) between 2 and 80),
  phone          text not null check (phone ~ '^[0-9+ -]{7,20}$'),
  bike           text not null check (length(trim(bike)) between 1 and 80),
  service_name   text not null check (length(service_name) between 1 and 80),
  booking_date   date not null,
  start_time     time not null,
  end_time       time not null,
  staff_id       bigint references staff(id) on delete set null,
  pickup         boolean not null default false,
  notes          text check (length(notes) <= 500),
  status         text not null check (status in ('pending', 'confirmed', 'rejected', 'cancelled', 'done')),
  created_at     timestamptz not null default now(),
  check (end_time > start_time)
);
create index if not exists bookings_day_idx on bookings (booking_date, staff_id);

create table if not exists admins (
  email text primary key check (email = lower(email))
);


-- ---------- HELPER FUNCTIONS ----------

-- The garage's local time (Nepal). Supabase servers run in UTC.
create or replace function garage_now() returns timestamp
language sql stable as $$
  select (now() at time zone 'Asia/Kathmandu');
$$;

-- Is the logged-in person an admin? (checks their email against the admins table)
create or replace function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from admins
    where email = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

-- How long a service takes (60 minutes if the admin hasn't set it yet)
create or replace function service_minutes(p_service text) returns int
language sql stable security definer set search_path = public as $$
  select coalesce((select minutes from service_durations where service_name = p_service), 60);
$$;

-- Staff who are working AND not busy for the whole time from p_start to p_end.
-- Pending bookings count as busy too, so a slot waiting for approval is held.
create or replace function free_staff(p_date date, p_start time, p_end time)
returns table (staff_id bigint, jobs_today bigint)
language sql stable security definer set search_path = public as $$
  select s.id,
         (select count(*) from bookings b2
           where b2.staff_id = s.id and b2.booking_date = p_date
             and b2.status in ('pending', 'confirmed')) as jobs_today
  from staff s
  join roster r on r.staff_id = s.id and r.work_date = p_date
  where s.active
    and r.start_time <= p_start
    and r.end_time   >= p_end
    and not exists (
      select 1 from bookings b
      where b.staff_id = s.id
        and b.booking_date = p_date
        and b.status in ('pending', 'confirmed')
        and b.start_time < p_end          -- the two time ranges overlap
        and b.end_time   > p_start
    );
$$;


-- ---------- FUNCTIONS THE PUBLIC WEBSITE CAN CALL ----------

-- 1. Is the garage open that day, and how are bookings confirmed?
create or replace function get_day_info(p_date date)
returns table (closed boolean, note text, mode text, has_staff boolean)
language sql stable security definer set search_path = public as $$
  select coalesce(d.closed, false),
         d.note,
         coalesce(d.mode, st.default_mode),
         exists (select 1 from roster r join staff s on s.id = r.staff_id
                 where r.work_date = p_date and s.active)
  from settings st
  left join day_rules d on d.rule_date = p_date
  where st.id = 1;
$$;

-- 2. Free start times for a service on a day, and how many mechanics are free
drop function if exists get_available_slots(text, date);
create or replace function get_available_slots(p_service text, p_date date)
returns table (slot time, slot_end time, free_count int)
language plpgsql stable security definer set search_path = public as $$
declare
  v_set      settings%rowtype;
  v_minutes  int := service_minutes(p_service);
  v_now      timestamp := garage_now();
  v_open     time;
  v_close    time;
  v_t        time;
  v_end      time;
  v_count    int;
begin
  select * into v_set from settings where id = 1;

  -- Not in the past, not too far ahead, not a closed day
  if p_date < v_now::date or p_date > v_now::date + v_set.max_days_ahead then return; end if;
  if exists (select 1 from day_rules where rule_date = p_date and closed) then return; end if;

  -- The day's working window = earliest shift start to latest shift end
  select min(r.start_time), max(r.end_time) into v_open, v_close
  from roster r join staff s on s.id = r.staff_id
  where r.work_date = p_date and s.active;
  if v_open is null then return; end if;

  v_t := v_open;
  loop
    v_end := v_t + make_interval(mins => v_minutes);
    exit when v_end > v_close or v_end <= v_t;     -- past closing (or past midnight)

    -- Skip times that are too soon (e.g. less than 1 hour from now, today)
    if (p_date + v_t) >= v_now + make_interval(mins => v_set.min_notice_minutes) then
      select count(*) into v_count from free_staff(p_date, v_t, v_end);
      if v_count > 0 then
        slot := v_t;
        slot_end := v_end;
        free_count := v_count;
        return next;
      end if;
    end if;

    v_t := v_t + make_interval(mins => v_set.slot_step_minutes);
    exit when v_t <= v_open;                         -- wrapped past midnight
  end loop;
end;
$$;

-- 3. Book a slot. Checks everything again and picks a free mechanic.
--    Returns the booking reference and whether it's confirmed or pending.
create or replace function book_slot(
  p_name text, p_phone text, p_bike text, p_service text,
  p_date date, p_time time, p_pickup boolean default false, p_notes text default null
)
returns table (ref text, status text, start_time time, end_time time)
language plpgsql volatile security definer set search_path = public as $$
declare
  v_set     settings%rowtype;
  v_minutes int := service_minutes(p_service);
  v_end     time := p_time + make_interval(mins => service_minutes(p_service));
  v_staff   bigint;
  v_mode    text;
  v_status  text;
  v_ref     text;
  v_now     timestamp := garage_now();
begin
  select * into v_set from settings where id = 1;

  -- Only one booking at a time per day can run this part. Two customers
  -- pressing "Book" at the same second can't both get the last mechanic.
  perform pg_advisory_xact_lock(hashtext('booking-' || p_date::text));

  if v_end <= p_time then raise exception 'INVALID_TIME' using hint = 'Service would run past midnight'; end if;
  if (p_date + p_time) < v_now + make_interval(mins => v_set.min_notice_minutes)
     or p_date > v_now::date + v_set.max_days_ahead then
    raise exception 'DATE_NOT_ALLOWED';
  end if;
  if exists (select 1 from day_rules where rule_date = p_date and closed) then
    raise exception 'CLOSED';
  end if;

  -- Simple spam protection: max 3 upcoming bookings per phone number
  if (select count(*) from bookings b
      where b.phone = p_phone and b.status in ('pending', 'confirmed')
        and b.booking_date >= v_now::date) >= 3 then
    raise exception 'TOO_MANY_BOOKINGS';
  end if;

  -- Pick the free mechanic with the fewest jobs that day (shares the work)
  select f.staff_id into v_staff
  from free_staff(p_date, p_time, v_end) f
  order by f.jobs_today, f.staff_id
  limit 1;
  if v_staff is null then raise exception 'SLOT_TAKEN'; end if;

  -- Instant or owner-approval? Day rule first, otherwise the default
  select coalesce(d.mode, v_set.default_mode) into v_mode
  from (select 1) x left join day_rules d on d.rule_date = p_date;
  v_status := case when v_mode = 'approval' then 'pending' else 'confirmed' end;

  insert into bookings (customer_name, phone, bike, service_name, booking_date,
                        start_time, end_time, staff_id, pickup, notes, status)
  values (trim(p_name), trim(p_phone), trim(p_bike), p_service, p_date,
          p_time, v_end, v_staff, coalesce(p_pickup, false), nullif(trim(p_notes), ''), v_status)
  returning bookings.ref into v_ref;

  ref := v_ref; status := v_status; start_time := p_time; end_time := v_end;
  return next;
end;
$$;


-- ---------- SECURITY (Row Level Security) ----------
-- With RLS on and no policy for "anon", customers can't read or change tables.
-- Admins (logged in, email in the admins table) can do everything.

alter table staff             enable row level security;
alter table roster            enable row level security;
alter table service_durations enable row level security;
alter table settings          enable row level security;
alter table day_rules         enable row level security;
alter table bookings          enable row level security;
alter table admins            enable row level security;

drop policy if exists admin_all on staff;             create policy admin_all on staff             for all to authenticated using (is_admin()) with check (is_admin());
drop policy if exists admin_all on roster;            create policy admin_all on roster            for all to authenticated using (is_admin()) with check (is_admin());
drop policy if exists admin_all on service_durations; create policy admin_all on service_durations for all to authenticated using (is_admin()) with check (is_admin());
drop policy if exists admin_all on settings;          create policy admin_all on settings          for all to authenticated using (is_admin()) with check (is_admin());
drop policy if exists admin_all on day_rules;         create policy admin_all on day_rules         for all to authenticated using (is_admin()) with check (is_admin());
drop policy if exists admin_all on bookings;          create policy admin_all on bookings          for all to authenticated using (is_admin()) with check (is_admin());
drop policy if exists admin_read on admins;           create policy admin_read on admins           for select to authenticated using (is_admin());
-- (Admins are added only here in the SQL editor, never from the website.)

-- Table access. (Works whether or not "Grant API access to new tables
-- automatically" was ticked when the project was created.)
-- Customers (anon): no table access at all – only the 3 functions below.
-- Logged-in users: allowed to try, but RLS above lets only admins through.
revoke all on staff, roster, service_durations, settings, day_rules, bookings, admins from anon;
grant select, insert, update, delete on staff, roster, service_durations, settings, day_rules, bookings to authenticated;
grant select on admins to authenticated;
revoke insert, update, delete on admins from authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- Functions: customers may only use the 3 public ones
revoke execute on function free_staff(date, time, time)  from public, anon, authenticated;
revoke execute on function service_minutes(text)         from public, anon, authenticated;
revoke execute on function garage_now()                  from public, anon;
grant  execute on function garage_now()                  to authenticated;
grant  execute on function get_day_info(date)                to anon, authenticated;
grant  execute on function get_available_slots(text, date)   to anon, authenticated;
grant  execute on function book_slot(text, text, text, text, date, time, boolean, text) to anon, authenticated;
grant  execute on function is_admin()                        to authenticated;


-- =====================================================
--  LAST STEP – make yourself an admin (change the email!)
--  Use the same email you'll create in Authentication → Users.
-- =====================================================
-- insert into admins (email) values ('your-email@example.com');
