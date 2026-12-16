-- Migration: adds "no_teacher" and "other" as valid day_marks types,
-- alongside the existing "suspended" and "holiday". Safe to run on an
-- existing Recordy database — only relaxes an existing check constraint.
-- If you're setting up Recordy fresh, you don't need this file; it's
-- already included in schema.sql.

alter table day_marks drop constraint day_marks_type_check;
alter table day_marks add constraint day_marks_type_check
  check (type in ('suspended', 'holiday', 'no_teacher', 'other'));
