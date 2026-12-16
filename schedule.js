// Date helpers. Unlike the design preview (which froze on a fixed demo
// month), the real app works off whatever month is being viewed and
// today's actual date.

export const WEEKDAY_ABBR = { 0: "Sun", 1: "Mon", 2: "Tue", 3: "Wed", 4: "Thu", 5: "Fri", 6: "Sat" };
export const WEEKDAY_FULL = {
  0: "Sunday",
  1: "Monday",
  2: "Tuesday",
  3: "Wednesday",
  4: "Thursday",
  5: "Friday",
  6: "Saturday",
};
export const STATUS_SYMBOL = { present: "/", late: "!", absent: "x" };

export const STATUS = {
  present: { label: "Present", color: "#2F5D50", bg: "#E7EFEA" },
  late: { label: "Late", color: "#C9922A", bg: "#F7EEDC" },
  absent: { label: "Absent", color: "#B5482F", bg: "#F5E6E1" },
};

// A group+date can be marked with one of these instead of (or alongside)
// normal attendance — e.g. class didn't happen that day. "note" applies to
// all of them (optional except where the UI chooses to require it).
export const DAY_MARK_META = {
  holiday: { label: "Holiday", color: "#8A4B7A", bg: "#F3E7EF" },
  suspended: { label: "Suspended", color: "#2E5A82", bg: "#E4EDF3" },
  no_teacher: { label: "No Teacher", color: "#B5482F", bg: "#F5E6E1" },
  other: { label: "Other", color: "#7A756A", bg: "#EFEBE1" },
};

export function toISODate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function todayISO() {
  return toISODate(new Date());
}

export function formatMMDDYYYY(isoDate) {
  const [y, m, d] = isoDate.split("-");
  return `${m}/${d}/${y}`;
}

export function weekdayOf(isoDate) {
  const [y, m, d] = isoDate.split("-").map(Number);
  return new Date(y, m - 1, d).getDay();
}

// Every date within [year, month] (month is 0-indexed) whose weekday is in
// scheduleDays, as ISO strings — this is what a group's calendar/roster
// actually has (or will have) session dates for.
export function sessionDatesInMonth(year, month, scheduleDays) {
  if (!scheduleDays || scheduleDays.length === 0) return [];
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const dates = [];
  for (let day = 1; day <= daysInMonth; day++) {
    const dow = new Date(year, month, day).getDay();
    if (scheduleDays.includes(dow)) dates.push(toISODate(new Date(year, month, day)));
  }
  return dates;
}

export function scheduleLabel(scheduleDays) {
  if (!scheduleDays || scheduleDays.length === 0) return "";
  const order = [1, 2, 3, 4, 5, 6, 0];
  const sorted = [...scheduleDays].sort((a, b) => order.indexOf(a) - order.indexOf(b));
  return `Every ${sorted.map((d) => WEEKDAY_ABBR[d]).join(" & ")}`;
}

export function rate(records) {
  const vals = Object.values(records || {});
  if (vals.length === 0) return 0;
  return Math.round((vals.filter((v) => v === "present").length / vals.length) * 100);
}

export function absentRateOf(records) {
  const vals = Object.values(records || {});
  if (vals.length === 0) return 0;
  return Math.round((vals.filter((v) => v === "absent").length / vals.length) * 100);
}
