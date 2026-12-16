// A student can belong to more than one group. These helpers work off the
// group-embedded member records the data hook already reshaped, rather
// than a separate normalized fetch, so the UI stays simple.

export function getAllStudents(groups) {
  const seen = new Map();
  for (const g of groups) {
    for (const m of g.members) {
      if (!seen.has(m.id)) seen.set(m.id, { id: m.id, name: m.name, gender: m.gender });
    }
  }
  return Array.from(seen.values());
}

export function getStudentEnrollments(groups, studentId) {
  return groups
    .map((g) => ({ group: g, member: g.members.find((m) => m.id === studentId) }))
    .filter((e) => e.member);
}

// A synthetic "group" representing every student across every real group,
// used when the admin picks "All students" instead of one class/team.
// Each member keeps a reference to its real group via _groupId/_groupName
// so edits, removals, and roll call still target the right place.
export function buildAllGroup(groups) {
  const members = groups.flatMap((g) => g.members.map((m) => ({ ...m, _groupId: g.id, _groupName: g.name })));
  return { id: "all", name: "All students", kind: "All", schedule: "", scheduleDays: [], members };
}
