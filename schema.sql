-- Recordy — database schema
-- Run this in the Supabase SQL editor (or `supabase db push` with the CLI).

-- ============================================================
-- Tables
-- ============================================================

-- Admin allowlist. Anyone signing in with Google whose email appears here
-- gets admin access; everyone else who signs in is treated as a normal
-- (non-admin) authenticated user with no special privileges.
create table if not exists admins (
  email text primary key
);

-- A class, team, club, etc.
create table if not exists groups (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  kind text not null default 'Class',
  schedule_label text not null default '',      -- e.g. "Every Tue & Thu, 9:00 AM"
  schedule_days smallint[] not null default '{}', -- 0=Sun .. 6=Sat (JS Date#getDay convention)
  created_at timestamptz not null default now()
);

-- A person. Global — the same student row is reused across every group
-- they belong to, via the enrollments table below.
create table if not exists students (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  gender text not null check (gender in ('F', 'M')),
  created_at timestamptz not null default now()
);

-- Which students belong to which groups. A student can have many rows here
-- (one per class/team), which is how multi-class membership works.
create table if not exists enrollments (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references groups(id) on delete cascade,
  student_id uuid not null references students(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (group_id, student_id)
);

-- One attendance mark per student, per group, per date.
create table if not exists attendance (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references groups(id) on delete cascade,
  student_id uuid not null references students(id) on delete cascade,
  date date not null,
  status text not null check (status in ('present', 'late', 'absent')),
  updated_at timestamptz not null default now(),
  unique (group_id, student_id, date)
);

create index if not exists attendance_group_date_idx on attendance (group_id, date);
create index if not exists enrollments_group_idx on enrollments (group_id);
create index if not exists enrollments_student_idx on enrollments (student_id);

-- Marks a date as Suspended (class cancelled) or Holiday for a specific
-- group, with an optional note. Surfaced in the Calendar pop-out. Not tied
-- to whether the date is normally a scheduled session — a holiday can be
-- declared on any date.
create table if not exists day_marks (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references groups(id) on delete cascade,
  date date not null,
  type text not null check (type in ('suspended', 'holiday', 'no_teacher', 'other')),
  note text not null default '',
  updated_at timestamptz not null default now(),
  unique (group_id, date)
);

create index if not exists day_marks_group_date_idx on day_marks (group_id, date);

-- ============================================================
-- Helper: is the currently-authenticated user an admin?
-- ============================================================
create or replace function is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from admins
    where email = (auth.jwt() ->> 'email')
  );
$$;

-- ============================================================
-- Row Level Security
-- ============================================================
-- Read access is open to anyone with the anon key (students pick their
-- name with no login, matching the app's design). Writes are restricted
-- to admins. Tighten the select policies later if you want attendance
-- data to require a login entirely.

alter table groups enable row level security;
alter table students enable row level security;
alter table enrollments enable row level security;
alter table attendance enable row level security;
alter table admins enable row level security;
alter table day_marks enable row level security;

create policy "groups readable by anyone" on groups for select using (true);
create policy "groups writable by admins" on groups for all
  using (is_admin()) with check (is_admin());

create policy "students readable by anyone" on students for select using (true);
create policy "students writable by admins" on students for all
  using (is_admin()) with check (is_admin());

create policy "enrollments readable by anyone" on enrollments for select using (true);
create policy "enrollments writable by admins" on enrollments for all
  using (is_admin()) with check (is_admin());

create policy "attendance readable by anyone" on attendance for select using (true);
create policy "attendance writable by admins" on attendance for all
  using (is_admin()) with check (is_admin());

create policy "day_marks readable by anyone" on day_marks for select using (true);
create policy "day_marks writable by admins" on day_marks for all
  using (is_admin()) with check (is_admin());

-- Only admins can read the admin list itself (avoid leaking who's an admin).
create policy "admins readable by admins" on admins for select using (is_admin());

-- ============================================================
-- Realtime
-- ============================================================
-- Enable realtime so every connected device (admin roll call, a student
-- checking their record) sees changes live.
alter publication supabase_realtime add table groups;
alter publication supabase_realtime add table students;
alter publication supabase_realtime add table enrollments;
alter publication supabase_realtime add table attendance;
alter publication supabase_realtime add table day_marks;

-- ============================================================
-- Seed your first admin
-- ============================================================
-- Run this once with your own Google account email so you can sign in:
-- insert into admins (email) values ('you@example.com');
