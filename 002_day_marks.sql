-- Migration: adds Suspended/Holiday day marking with a note.
-- Safe to run on an existing Recordy database that was set up before this
-- feature — everything here is additive (new table + policies only).
-- If you're setting up Recordy fresh, you don't need this file; it's
-- already included in schema.sql.

create table if not exists day_marks (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references groups(id) on delete cascade,
  date date not null,
  type text not null check (type in ('suspended', 'holiday')),
  note text not null default '',
  updated_at timestamptz not null default now(),
  unique (group_id, date)
);

create index if not exists day_marks_group_date_idx on day_marks (group_id, date);

alter table day_marks enable row level security;

create policy "day_marks readable by anyone" on day_marks for select using (true);
create policy "day_marks writable by admins" on day_marks for all
  using (is_admin()) with check (is_admin());

alter publication supabase_realtime add table day_marks;
