# Recordy — Documentation

Attendance tracking for classes and teams. Admins run roll call, manage
rosters, and review attendance trends; students check their own record and
calendar without ever needing an account.

---

## 1. Overview

| | |
|---|---|
| **Frontend** | React 18 + Vite |
| **Backend** | Supabase (Postgres, Auth, Realtime) |
| **Mobile wrapper** | Capacitor (Android + iOS) |
| **Charts** | Recharts |
| **Admin auth** | Google OAuth via Supabase Auth |
| **Student auth** | None — name-based selection, no login |

Recordy has two roles with very different access models:

- **Admin** — signs in with Google. Can create classes/teams ("groups"),
  enroll students, take roll call, edit records, and view statistics.
  Write access is restricted to accounts on an allowlist.
- **Student** — no login. Picks their name from a list and sees their own
  attendance, calendar, and stats, read-only.

---

## 2. Roles & permissions

### Admin
Admin status is determined by Postgres Row Level Security, not anything in
the frontend: after signing in with Google, the app queries the `admins`
table; because that table's `select` policy only allows admins to read it
at all, getting any row back is itself proof of admin status (see
`useRecordyData.js`, `checkAdmin`). There's no client-side "trust me, I'm
an admin" flag anywhere.

To grant admin access, insert the person's Google account email into the
`admins` table:
```sql
insert into admins (email) values ('teacher@example.com');
```

### Student
Students never authenticate. Anyone with the app can open the student
flow, see the full list of enrolled students' names, and pick one to view
that person's attendance. This matches the original product decision to
keep the student side frictionless — no accounts to manage, no passwords
to reset.

**Trade-off to know:** because reads are open to anyone with the Supabase
anon key, attendance data isn't private to a logged-in student — anyone
who picks a name can see that name's records. If that stops being
acceptable, the fix is tightening the `select` policies in
`supabase/schema.sql` to require authentication (see §7).

---

## 3. Core concepts

### Groups
A group is a class, team, or club — anything with a name, a meeting
schedule, and a roster. Each group has:
- `name` — e.g. "Period 3 — Algebra II"
- `kind` — freeform label, e.g. "Class" or "Team"
- `schedule_days` — which weekdays it meets (`0`=Sunday..`6`=Saturday),
  used to know which calendar dates are actual sessions
- `schedule_label` — the human-readable version, e.g. "Every Tue & Thu"

### Students
Students are **global** — one row per person, independent of any group.
This is what makes multi-class membership possible: a student who's in
both a homeroom and a sports team is *one* row in `students`, linked to
*two* rows in `enrollments`.

### Enrollments
The join table between `students` and `groups`. A student can have any
number of enrollments. Removing a student from one group ("Remove from
this group" in Records) deletes only that enrollment — it does not touch
the student's other classes or their global record.

### Attendance
One row per `(group, student, date)`, with a `status` of `present`,
`late`, or `absent`. Because it's keyed by group as well as student, the
same person can be `present` in one class and `absent` from another on
the same day — each class's attendance is independent.

### "All students" view
A synthetic, read-side-only aggregation (built in
`src/lib/students.js#buildAllGroup`) that merges every group's members
into one list for the Roster, Calendar, and Statistics tabs. It's not a
real group in the database — selecting it just changes what the frontend
queries and displays. You can't add or enroll a student while "All
students" is selected, since there's no single group to enroll them into.

---

## 4. Admin features

| Tab | What it does |
|---|---|
| **Roster** | Today's roll call for the selected group. Tap anywhere on a student's row to cycle their status for today: present → late → absent. |
| **Calendar** | Month view scoped to the selected group (or all groups). Highlighted dates had a scheduled session. Tap a date to see who was present/late/absent, with a female/male breakdown. |
| **Records** | Manage the roster: add a brand-new student, or enroll an existing student (from any other class) into this one via "Select existing." Tap a student to open a pop-out where you edit their name, gender, and full attendance history. |
| **Statistics** | Attendance-by-day trend, per-student attendance rate, and per-student absence rate, plus headline numbers (student count, gender split, average attendance, overall absence rate). |

All four tabs respect whichever group is selected via the group-picker
icon in the top-left (which doubles as the app logo). That same menu is
where you create a new group — pick a name and which weekdays it meets.

## 5. Student features

| Tab | What it does |
|---|---|
| **Student** | One card per class the student is enrolled in, showing their attendance rate and a schedule. "View full record" opens a day-by-day breakdown for that class. |
| **Calendar** | Same month-view calendar as admin, but scoped to only the student's own classes, and only showing their own status per date — not the whole class roster. |
| **Statistics** | Overall attendance rate across every class, plus a present/late/absent breakdown per class. |

---

## 6. Architecture

```
                     ┌─────────────────────────┐
                     │   React app (Vite)      │
                     │  src/App.jsx routes     │
                     │  between Admin/Student  │
                     └───────────┬─────────────┘
                                 │
                     useRecordyData() hook
                                 │
              ┌──────────────────┴───────────────────┐
              │                                       │
       Supabase Auth                          Supabase Postgres
     (Google OAuth, admin                  groups / students /
      allowlist check)                  enrollments / attendance
              │                                       │
              └──────────────── Realtime ─────────────┘
                   (postgres_changes subscription
                    refreshes every connected client)
```

The frontend never holds its own source of truth — every mutation
(`addStudent`, `cycleStatus`, `updateStudent`, etc., all in
`src/hooks/useRecordyData.js`) writes directly to Supabase and relies on
the Realtime subscription to refresh local state, for the tab that made
the change *and* every other connected device. This is the same pattern
as watching a shared Google Sheet update live.

### Project structure
```
src/
  supabaseClient.js         Supabase client singleton
  hooks/useRecordyData.js   all reads/writes + auth + Realtime — the only
                             file that talks to Supabase directly
  lib/schedule.js           date/weekday/status formatting helpers
  lib/students.js           multi-group helpers (dedupe, "All students")
  lib/stats.js              chart data shaping for Statistics
  components/               one file per view or reusable piece
  App.jsx                   top bar, tab routing, admin/student gating
supabase/schema.sql         tables, RLS policies, Realtime config
capacitor.config.json         native wrapper config
```

---

## 7. Data model reference

```sql
admins        (email primary key)

groups        (id, name, kind, schedule_label, schedule_days[], created_at)

students      (id, name, gender, created_at)

enrollments   (id, group_id → groups, student_id → students, created_at)
              unique (group_id, student_id)

attendance    (id, group_id → groups, student_id → students, date, status,
               updated_at)
              unique (group_id, student_id, date)
```

Row Level Security is enabled on every table. The `is_admin()` SQL
function checks whether the signed-in user's JWT email exists in
`admins`; every write policy (`insert`/`update`/`delete`) requires it.
Read (`select`) policies are currently open (`using (true)`) to support
the no-login student flow — see the trade-off note in §2.

---

## 8. Setup

Full step-by-step is in `README.md`. Summary:

1. Create a Supabase project, run `supabase/schema.sql` in the SQL editor.
2. Insert your own email into `admins`.
3. Enable Google as an Auth provider in Supabase (requires a Google Cloud
   OAuth client ID/secret).
4. `npm install`, copy `.env.example` → `.env`, fill in your Supabase URL
   and anon key.
5. `npm run dev` for local development, or `npm run build` for a
   production bundle.
6. `npx cap add android` / `npx cap add ios`, then `npx cap sync` to wrap
   the built web app for native platforms.

---

## 9. Known limitations & possible next steps

- **Student reads are unauthenticated.** Anyone with the app link can view
  any student's attendance by picking their name. Fine for a low-stakes
  classroom tool; not appropriate if attendance data needs to be private
  per-student. Fix: require login (e.g. a lightweight magic-link or PIN
  per student) and scope `select` policies to `auth.uid()`.
- **Google Sign-In in Capacitor uses the browser-redirect flow**, not a
  native SDK. It works, but isn't as seamless as a true native Google
  Sign-In button. See the README for the plugin-based alternative if this
  becomes a problem.
- **No push notifications yet.** Nothing currently notifies a student when
  they're marked absent, or notifies an admin of anything. Supabase
  Realtime is already wired up for live sync, which is most of the
  plumbing a notification feature would build on.
- **No CSV/PDF export.** Statistics are visual only right now; there's no
  "export attendance report" feature.
- **Single school/organization only.** There's no multi-tenant concept —
  every admin in the `admins` table can see and edit every group. Fine
  for one teacher, team, or small org; would need a `org_id` column and
  updated RLS policies to support multiple separate organizations sharing
  one deployment.
