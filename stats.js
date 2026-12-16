import { rate, absentRateOf } from "./schedule";

// Every date that has at least one attendance record for this group,
// across all its members — this is what "attendance by day" charts over,
// since a real app accumulates history rather than living in one frozen
// demo month.
export function unionRecordedDates(group) {
  const set = new Set();
  for (const m of group.members) for (const d of Object.keys(m.records)) set.add(d);
  return Array.from(set).sort();
}

export function trendData(group) {
  const dates = unionRecordedDates(group);
  return dates.map((d) => {
    let present = 0,
      late = 0,
      absent = 0;
    for (const m of group.members) {
      const status = m.records[d];
      if (status === "present") present++;
      else if (status === "late") late++;
      else if (status === "absent") absent++;
    }
    return { date: d.slice(5), Present: present, Late: late, Absent: absent };
  });
}

export function studentRateData(group) {
  return group.members.map((m) => ({ name: m.name.split(" ")[0], rate: rate(m.records) }));
}

export function studentAbsentRateData(group) {
  return group.members.map((m) => ({ name: m.name.split(" ")[0], rate: absentRateOf(m.records) }));
}
