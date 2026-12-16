import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Pencil } from "lucide-react";
import Modal from "./Modal";
import DayMarkEditor from "./DayMarkEditor";
import { StatTile, NameList } from "./StatDisplay";
import {
  STATUS,
  STATUS_SYMBOL,
  WEEKDAY_ABBR,
  DAY_MARK_META,
  sessionDatesInMonth,
  toISODate,
  todayISO,
} from "../lib/schedule";

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

function daySummary(group, dateISO) {
  const rows = group.members.map((m) => ({ ...m, status: m.records[dateISO] }));
  return {
    total: group.members.length,
    female: group.members.filter((m) => m.gender === "F"),
    male: group.members.filter((m) => m.gender === "M"),
    present: rows.filter((r) => r.status === "present"),
    late: rows.filter((r) => r.status === "late"),
    absent: rows.filter((r) => r.status === "absent"),
    unrecorded: rows.filter((r) => !r.status),
  };
}

// meId: member mode — only that student's own classes/status.
// groupId: admin mode scoped to one group ("all" or undefined shows every group).
// isAdmin/setDayMark/clearDayMark: enables marking a date Suspended/Holiday with a note.
export default function Calendar({ groups, meId, groupId, isAdmin, setDayMark, clearDayMark, setStatus, markAll }) {
  const now = new Date();
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());
  const [selected, setSelected] = useState(null);

  const relevantGroups = meId
    ? groups.filter((g) => g.members.some((m) => m.id === meId))
    : groupId && groupId !== "all"
    ? groups.filter((g) => g.id === groupId)
    : groups;

  const sessionsByGroup = useMemo(() => {
    const map = new Map();
    for (const g of relevantGroups) map.set(g.id, sessionDatesInMonth(viewYear, viewMonth, g.scheduleDays));
    return map;
  }, [relevantGroups, viewYear, viewMonth]);

  // What each date on the grid should look like: a mark takes visual
  // priority over a plain scheduled session. Priority among mark types
  // themselves (when different groups disagree on the same date) follows
  // MARK_PRIORITY below, most attention-worthy first.
  const MARK_PRIORITY = ["holiday", "suspended", "no_teacher", "other"];
  const dateKind = useMemo(() => {
    const map = new Map();
    for (const g of relevantGroups) {
      for (const d of sessionsByGroup.get(g.id) || []) {
        if (!map.has(d)) map.set(d, "session");
      }
      for (const [d, mark] of Object.entries(g.dayMarks || {})) {
        const current = map.get(d);
        const currentRank = current ? MARK_PRIORITY.indexOf(current) : Infinity;
        const markRank = MARK_PRIORITY.indexOf(mark.type);
        if (markRank !== -1 && markRank < currentRank) map.set(d, mark.type);
      }
    }
    return map;
  }, [relevantGroups, sessionsByGroup]);

  const firstDow = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const cells = [...Array(firstDow).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];

  const groupsToShow = selected
    ? relevantGroups.filter((g) => (sessionsByGroup.get(g.id) || []).includes(selected) || g.dayMarks?.[selected])
    : [];
  // Admins can open and edit every group on any date, not only scheduled
  // ones (make-up classes, corrections). Scheduled groups are listed first.
  const adminGroups = selected
    ? [...relevantGroups].sort(
        (a, b) =>
          Number((sessionsByGroup.get(b.id) || []).includes(selected) || Boolean(b.dayMarks?.[selected])) -
          Number((sessionsByGroup.get(a.id) || []).includes(selected) || Boolean(a.dayMarks?.[selected]))
      )
    : [];
  const selectedDow = selected ? new Date(selected).getDay() : null;
  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleDateString(undefined, { month: "long", year: "numeric" });
  const modalTitle = selected && selectedDow !== null ? `${WEEKDAY_ABBR[selectedDow]}, ${selected}` : selected;

  function changeMonth(delta) {
    const d = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
    setSelected(null);
  }

  const cellStyle = {
    session: { bg: "#E7EFEA", fg: "#1C2321" },
    ...Object.fromEntries(Object.entries(DAY_MARK_META).map(([k, v]) => [k, { bg: v.bg, fg: v.color }])),
  };

  return (
    <div className="main-col" style={{ flex: 1 }}>
      <div style={{ maxWidth: 520, margin: "0 auto" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 14, marginBottom: 14 }}>
          <button onClick={() => changeMonth(-1)} style={{ border: "none", background: "#EFEBE1", borderRadius: 6, padding: 6, display: "flex" }}>
            <ChevronLeft size={15} color="#5C574C" />
          </button>
          <h1 className="disp" style={{ fontSize: 20, fontWeight: 700, margin: 0, letterSpacing: -0.3, minWidth: 160, textAlign: "center" }}>
            {monthLabel}
          </h1>
          <button onClick={() => changeMonth(1)} style={{ border: "none", background: "#EFEBE1", borderRadius: 6, padding: 6, display: "flex" }}>
            <ChevronRight size={15} color="#5C574C" />
          </button>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 4, marginBottom: 4 }}>
          {WEEKDAYS.map((w) => (
            <div key={w} className="mono" style={{ textAlign: "center", fontSize: 10.5, color: "#9B968A", fontWeight: 600 }}>
              {w}
            </div>
          ))}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 4 }}>
          {cells.map((day, i) => {
            if (day === null) return <div key={`b${i}`} />;
            const label = toISODate(new Date(viewYear, viewMonth, day));
            const kind = dateKind.get(label);
            // Admins can open any date (to mark it), even ones with no
            // session yet; students/read-only view only opens dates that
            // already have something to show.
            const canOpen = Boolean(kind) || isAdmin;
            const style = kind ? cellStyle[kind] : { bg: "transparent", fg: "#C9C4B8" };
            return (
              <button
                key={day}
                disabled={!canOpen}
                onClick={() => setSelected(label)}
                style={{
                  aspectRatio: "1",
                  border: "none",
                  borderRadius: 8,
                  background: style.bg,
                  color: style.fg,
                  fontSize: 13,
                  fontWeight: kind ? 600 : 400,
                  outline: label === todayISO() ? "2px solid #2F5D50" : "none",
                  outlineOffset: -2,
                  cursor: canOpen ? "pointer" : "default",
                }}
              >
                {day}
              </button>
            );
          })}
        </div>

        <div style={{ textAlign: "center", marginTop: 12 }}>
          <button
            onClick={() => {
              const n = new Date();
              setViewYear(n.getFullYear());
              setViewMonth(n.getMonth());
              setSelected(null);
            }}
            style={{ border: "1px solid #DAD6CC", background: "#FFFFFF", color: "#2F5D50", borderRadius: 6, padding: "5px 12px", fontSize: 12, fontWeight: 600 }}
          >
            Today
          </button>
        </div>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 16, marginTop: 14, flexWrap: "wrap" }}>
          <Legend color="#E7EFEA" label="Scheduled session" />
          {Object.entries(DAY_MARK_META).map(([k, v]) => (
            <Legend key={k} color={v.bg} label={v.label} />
          ))}
        </div>
      </div>

      {selected && (
        <Modal title={modalTitle} onClose={() => setSelected(null)} maxWidth={meId ? 380 : 640}>
          {isAdmin && !meId ? (
            adminGroups.map((g, gi) => (
              <CalendarGroupDayDetail
                key={`${g.id}-${selected}`}
                group={g}
                dateISO={selected}
                scheduled={(sessionsByGroup.get(g.id) || []).includes(selected)}
                isLast={gi === adminGroups.length - 1}
                isAdmin={isAdmin}
                setDayMark={setDayMark}
                clearDayMark={clearDayMark}
                setStatus={setStatus}
                markAll={markAll}
              />
            ))
          ) : groupsToShow.length === 0 ? (
            <p style={{ fontSize: 13, color: "#9B968A", margin: 0 }}>No session on this day.</p>
          ) : meId ? (
            <div style={{ border: "1px solid #EFEBE1", borderRadius: 8, overflow: "hidden" }}>
              {groupsToShow.map((g, gi) => {
                const mark = g.dayMarks?.[selected];
                const member = g.members.find((m) => m.id === meId);
                const status = member.records[selected] || "absent";
                const s = STATUS[status];
                return (
                  <div key={g.id} style={{ padding: "10px 14px", borderTop: gi === 0 ? "none" : "1px solid #EFEBE1" }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                      <span style={{ fontSize: 14, fontWeight: 500 }}>{g.name}</span>
                      {mark ? (
                        <span
                          className="mono"
                          style={{ fontSize: 11, fontWeight: 700, color: DAY_MARK_META[mark.type].color, background: DAY_MARK_META[mark.type].bg, padding: "3px 9px", borderRadius: 20 }}
                        >
                          {DAY_MARK_META[mark.type].label.toUpperCase()}
                        </span>
                      ) : (
                        <div style={{ display: "flex", alignItems: "center", gap: 6, background: s.bg, color: s.color, padding: "4px 10px", borderRadius: 20, fontSize: 12, fontWeight: 600 }}>
                          <span style={{ fontWeight: 700 }}>{STATUS_SYMBOL[status]}</span>
                          {s.label}
                        </div>
                      )}
                    </div>
                    {mark?.note && <p style={{ fontSize: 12.5, color: "#7A756A", margin: "6px 0 0" }}>{mark.note}</p>}
                  </div>
                );
              })}
            </div>
          ) : (
            groupsToShow.map((g, gi) => (
              <CalendarGroupDayDetail
                key={`${g.id}-${selected}`}
                group={g}
                dateISO={selected}
                isLast={gi === groupsToShow.length - 1}
                isAdmin={isAdmin}
                setDayMark={setDayMark}
                clearDayMark={clearDayMark}
                setStatus={setStatus}
                markAll={markAll}
              />
            ))
          )}
        </Modal>
      )}
    </div>
  );
}

function Legend({ color, label }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
      <div style={{ width: 10, height: 10, borderRadius: 3, background: color }} />
      <span style={{ fontSize: 12, color: "#5C574C" }}>{label}</span>
    </div>
  );
}


function CalendarGroupDayDetail({ group: g, dateISO, scheduled = true, isLast, isAdmin, setDayMark, clearDayMark, setStatus, markAll }) {
  const [editing, setEditing] = useState(false);
  const mark = g.dayMarks?.[dateISO];
  const summary = daySummary(g, dateISO);

  return (
    <div style={{ marginBottom: isLast ? 0 : 26 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10, flexWrap: "wrap" }}>
        <span className="disp" style={{ fontSize: 15, fontWeight: 700 }}>{g.name}</span>
        {g.schedule && (
          <span className="mono" style={{ fontSize: 11, color: "#7A9E8E" }}>{g.schedule}</span>
        )}
        {!scheduled && !mark && (
          <span style={{ fontSize: 10.5, color: "#7A756A", background: "#EFEBE1", borderRadius: 20, padding: "2px 8px" }}>Not a scheduled day</span>
        )}
        {isAdmin && (
          <button
            onClick={() => setEditing((e) => !e)}
            style={{
              marginLeft: "auto",
              display: "flex",
              alignItems: "center",
              gap: 5,
              border: "1px solid #2F5D50",
              background: "#2F5D50",
              color: "#F7F5F0",
              borderRadius: 6,
              padding: "4px 10px",
              fontSize: 12,
              fontWeight: 600,
            }}
          >
            <Pencil size={12} /> {editing ? "Done" : "Edit"}
          </button>
        )}
      </div>

      {mark && (
        <div style={{ background: DAY_MARK_META[mark.type].bg, color: DAY_MARK_META[mark.type].color, borderRadius: 8, padding: "10px 12px", marginBottom: 14 }}>
          <div style={{ fontSize: 12.5, fontWeight: 700 }}>{DAY_MARK_META[mark.type].label.toUpperCase()}</div>
          {mark.note && <div style={{ fontSize: 13, marginTop: 3 }}>{mark.note}</div>}
        </div>
      )}

      {(!mark || editing) && (
        <>
          <div className="stat-tiles" style={{ marginBottom: 14 }}>
            <StatTile label="Total students" value={summary.total} color="#1C2321" bg="#EFEBE1" />
            <StatTile label="Female" value={summary.female.length} color="#8A4B7A" bg="#F3E7EF" />
            <StatTile label="Male" value={summary.male.length} color="#2E5A82" bg="#E4EDF3" />
            <StatTile label="Absent" value={summary.absent.length} color={STATUS.absent.color} bg={STATUS.absent.bg} />
            <StatTile label="Late" value={summary.late.length} color={STATUS.late.color} bg={STATUS.late.bg} />
            <StatTile label="Present" value={summary.present.length} color={STATUS.present.color} bg={STATUS.present.bg} />
          </div>

          {editing ? (
            <AttendanceEditor
              group={g}
              dateISO={dateISO}
              setStatus={setStatus}
              markAll={markAll}
            />
          ) : (
            <div className="name-lists">
              <NameList title="Absent" people={summary.absent} color={STATUS.absent.color} bg={STATUS.absent.bg} symbol={STATUS_SYMBOL.absent} />
              <NameList title="Late" people={summary.late} color={STATUS.late.color} bg={STATUS.late.bg} symbol={STATUS_SYMBOL.late} />
              <NameList title="Present" people={summary.present} color={STATUS.present.color} bg={STATUS.present.bg} symbol={STATUS_SYMBOL.present} />
            </div>
          )}
        </>
      )}

      {isAdmin && editing && (
        <DayMarkEditor
          mark={mark}
          onSet={(type, note) => setDayMark(g.id, dateISO, type, note)}
          onClear={() => clearDayMark(g.id, dateISO)}
        />
      )}
    </div>
  );
}

// One row per student with explicit Present / Late / Absent buttons, plus a
// small clear button to return the student to "not recorded" for this date.
function AttendanceEditor({ group, dateISO, setStatus, markAll }) {
  const members = group.members;
  return (
    <div style={{ border: "1px solid #DAD6CC", borderRadius: 10, background: "#FFFFFF", overflow: "hidden" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, padding: "8px 12px", background: "#F1EEE6", borderBottom: "1px solid #DAD6CC" }}>
        <span style={{ fontSize: 12, fontWeight: 600, color: "#5C574C" }}>Tap a status for each student</span>
        <button
          onClick={() => markAll(group.id, members.map((m) => m.id), dateISO, "present")}
          style={{ border: "none", background: STATUS.present.bg, color: STATUS.present.color, borderRadius: 6, padding: "5px 10px", fontSize: 12, fontWeight: 700 }}
        >
          All present
        </button>
      </div>
      {members.length === 0 && <div style={{ padding: 14, fontSize: 12.5, color: "#9B968A" }}>No students in this group.</div>}
      {members.map((m, i) => {
        const current = m.records[dateISO];
        return (
          <div key={m.id} style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 12px", borderTop: i === 0 ? "none" : "1px solid #EFEBE1", flexWrap: "wrap" }}>
            <span style={{ flex: "1 1 120px", minWidth: 0, fontSize: 13.5, fontWeight: 500, overflowWrap: "anywhere" }}>{m.name}</span>
            <div style={{ display: "flex", gap: 4 }}>
              {["present", "late", "absent"].map((st) => {
                const on = current === st;
                return (
                  <button
                    key={st}
                    onClick={() => setStatus(group.id, m.id, dateISO, st)}
                    title={STATUS[st].label}
                    style={{
                      minWidth: 34,
                      height: 30,
                      border: on ? "none" : "1px solid #DAD6CC",
                      borderRadius: 6,
                      fontWeight: 700,
                      fontSize: 14,
                      background: on ? STATUS[st].color : "#FFFFFF",
                      color: on ? "#FFFFFF" : STATUS[st].color,
                    }}
                  >
                    {STATUS_SYMBOL[st]}
                  </button>
                );
              })}
              <button
                onClick={() => setStatus(group.id, m.id, dateISO, null)}
                title="Clear (not recorded)"
                disabled={!current}
                style={{ width: 30, height: 30, border: "1px solid #DAD6CC", borderRadius: 6, background: "#FFFFFF", color: "#9B968A", fontSize: 13, opacity: current ? 1 : 0.4 }}
              >
                ∅
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
