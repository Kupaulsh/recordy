import { useState } from "react";
import { Flag } from "lucide-react";
import { STATUS, STATUS_SYMBOL, DAY_MARK_META, WEEKDAY_FULL, rate, todayISO, formatMMDDYYYY, weekdayOf } from "../lib/schedule";
import DayMarkEditor from "./DayMarkEditor";

export default function Roster({ groups, activeGroup, activeGroupId, cycleStatus, markAll, setDayMark, clearDayMark }) {
  const today = todayISO();
  const todayWeekday = WEEKDAY_FULL[weekdayOf(today)];
  const isAll = activeGroupId === "all";

  const sections = isAll
    ? groups.map((g) => ({ group: g, members: activeGroup.members.filter((m) => m._groupId === g.id) }))
    : [{ group: activeGroup, members: activeGroup.members }];

  return (
    <div className="main-col" style={{ flex: 1 }}>
      <div style={{ marginBottom: 18 }}>
        <h1 className="disp" style={{ fontSize: 24, fontWeight: 700, margin: 0, letterSpacing: -0.4 }}>
          {activeGroup.name}
        </h1>
        {!isAll && activeGroup.schedule && (
          <p className="mono" style={{ fontSize: 15, color: "#7A9E8E", margin: "5px 0 0" }}>
            {activeGroup.schedule}
          </p>
        )}
        <p className="mono" style={{ fontSize: 13, color: "#9B968A", margin: "4px 0 0" }}>
          {todayWeekday}, {formatMMDDYYYY(today)}
        </p>
      </div>

      {sections.map(({ group, members }) => (
        <RosterSection
          key={group.id}
          group={group}
          members={members}
          today={today}
          isAll={isAll}
          cycleStatus={cycleStatus}
          markAll={markAll}
          setDayMark={setDayMark}
          clearDayMark={clearDayMark}
        />
      ))}
    </div>
  );
}

function RosterSection({ group, members, today, isAll, cycleStatus, markAll, setDayMark, clearDayMark }) {
  const [markOpen, setMarkOpen] = useState(false);
  const mark = group.dayMarks?.[today];
  const counts = { present: 0, late: 0, absent: 0 };
  for (const m of members) counts[m.records[today] || "absent"]++;

  return (
    <div style={{ marginBottom: isAll ? 26 : 0 }}>
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 10, marginBottom: 10, flexWrap: "wrap" }}>
        <div>
          {isAll && (
            <div style={{ display: "flex", alignItems: "baseline", gap: 8, flexWrap: "wrap" }}>
              <span className="disp" style={{ fontSize: 16, fontWeight: 700 }}>
                {group.name}
              </span>
              {group.schedule && (
                <span className="mono" style={{ fontSize: 11, color: "#7A9E8E" }}>
                  {group.schedule}
                </span>
              )}
            </div>
          )}
          {mark && (
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                marginTop: isAll ? 6 : 0,
                background: DAY_MARK_META[mark.type].bg,
                color: DAY_MARK_META[mark.type].color,
                borderRadius: 20,
                padding: "4px 10px",
                fontSize: 12,
                fontWeight: 600,
              }}
            >
              {DAY_MARK_META[mark.type].label}
              {mark.note && <span style={{ fontWeight: 400 }}>— {mark.note}</span>}
            </div>
          )}
        </div>

        <div style={{ position: "relative" }}>
          <button
            onClick={() => setMarkOpen((o) => !o)}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              border: "1px solid #DAD6CC",
              background: "#FFFFFF",
              color: "#5C574C",
              padding: "7px 12px",
              borderRadius: 7,
              fontSize: 12.5,
              fontWeight: 600,
            }}
          >
            <Flag size={13} />
            {mark ? "Edit mark" : "Mark day"}
          </button>
          {markOpen && (
            <>
              <div onClick={() => setMarkOpen(false)} style={{ position: "fixed", inset: 0, zIndex: 30 }} />
              <div style={{ position: "absolute", top: "calc(100% + 4px)", right: 0, width: 260, zIndex: 31 }}>
                <DayMarkEditor
                  key={`${group.id}-${today}`}
                  mark={mark}
                  onSet={(type, note) => {
                    setDayMark(group.id, today, type, note);
                    setMarkOpen(false);
                  }}
                  onClear={
                    mark
                      ? () => {
                          clearDayMark(group.id, today);
                          setMarkOpen(false);
                        }
                      : null
                  }
                />
              </div>
            </>
          )}
        </div>
      </div>

      {members.length > 0 && (
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10, flexWrap: "wrap" }}>
          {["present", "late", "absent"].map((st) => (
            <span key={st} className="mono" style={{ background: STATUS[st].bg, color: STATUS[st].color, borderRadius: 20, padding: "3px 10px", fontSize: 12, fontWeight: 700 }}>
              {STATUS_SYMBOL[st]} {counts[st]}
            </span>
          ))}
          <button
            onClick={() => markAll(group.id, members.map((m) => m.id), today, "present")}
            style={{ marginLeft: "auto", border: "1px solid #DAD6CC", background: "#FFFFFF", color: STATUS.present.color, borderRadius: 6, padding: "5px 11px", fontSize: 12, fontWeight: 700 }}
          >
            Mark all present
          </button>
        </div>
      )}

      <div style={{ border: "1px solid #DAD6CC", borderRadius: 10, overflow: "hidden", background: "#FFFFFF" }}>
        <div style={{ display: "grid", gridTemplateColumns: "40px 1fr 70px", background: "#F1EEE6", borderBottom: "1px solid #DAD6CC" }}>
          <div />
          <div style={{ padding: "10px 14px", fontSize: 11, fontWeight: 600, color: "#5C574C" }}>STUDENT</div>
          <div className="mono" style={{ padding: "10px 6px", fontSize: 11, fontWeight: 600, color: "#5C574C", textAlign: "center" }}>
            RATE
          </div>
        </div>

        {members.length === 0 && (
          <div style={{ padding: 20, textAlign: "center", fontSize: 13, color: "#9B968A" }}>No students in this group yet.</div>
        )}

        {members.map((m) => {
          const status = m.records[today] || "absent";
          const s = STATUS[status];
          return (
            <div
              key={m.id}
              onClick={() => cycleStatus(group.id, m.id, today)}
              className="rowhover"
              title={s.label}
              style={{
                display: "grid",
                gridTemplateColumns: "40px 1fr 70px",
                borderBottom: "1px solid #EFEBE1",
                alignItems: "center",
                cursor: "pointer",
              }}
            >
              <div style={{ display: "flex", justifyContent: "center" }}>
                <div
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: 6,
                    background: s.bg,
                    color: s.color,
                    fontWeight: 700,
                    fontSize: 13,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  {STATUS_SYMBOL[status]}
                </div>
              </div>
              <div style={{ padding: "12px 14px", fontSize: 14, fontWeight: 500, overflowWrap: "anywhere" }}>{m.name}</div>
              <div className="mono" style={{ textAlign: "center", fontSize: 13, fontWeight: 600, color: "#2F5D50" }}>
                {rate(m.records)}%
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
