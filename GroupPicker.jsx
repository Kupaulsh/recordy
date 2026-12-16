import { useState } from "react";
import { Plus, User, Pencil } from "lucide-react";
import { WEEKDAY_ABBR, todayISO, weekdayOf } from "../lib/schedule";

const WEEKDAY_TOGGLES = [1, 2, 3, 4, 5, 6, 0]; // Mon..Sun order

function scheduleDaysAbbr(scheduleDays) {
  if (!scheduleDays || scheduleDays.length === 0) return "";
  return WEEKDAY_TOGGLES.filter((d) => scheduleDays.includes(d)).map((d) => WEEKDAY_ABBR[d]).join(" ");
}

// Weekday abbreviations in a fixed-width left column; wraps onto extra lines
// for groups that meet on many days so it never pushes the name out.
function DaysCol({ days }) {
  const text = scheduleDaysAbbr(days);
  return (
    <span
      className="mono"
      style={{ flex: "0 0 58px", fontSize: 10.5, lineHeight: 1.35, fontWeight: 600, color: text ? "#7A9E8E" : "#C9C4B8", paddingTop: 1 }}
    >
      {text
        ? text.split(" ").map((d) => (
            <span key={d} style={{ display: "inline-block", marginRight: 5 }}>
              {d}
            </span>
          ))
        : "—"}
    </span>
  );
}

const nameStyle = { flex: 1, minWidth: 0, fontSize: 13, lineHeight: 1.3, color: "#1C2321", overflowWrap: "anywhere" };

export default function GroupPicker({ groups, value, onChange, onAddGroup, onUpdateGroup, asLogo }) {
  const [open, setOpen] = useState(false);
  const [formMode, setFormMode] = useState(null); // null | "add" | <groupId being edited>
  const [formName, setFormName] = useState("");
  const [formDays, setFormDays] = useState([]);

  const todayDow = weekdayOf(todayISO());
  const todayGroups = groups.filter((g) => (g.scheduleDays || []).includes(todayDow));

  const selectedGroup = groups.find((g) => g.id === value);
  const triggerTitle = value === "all" ? "All students" : selectedGroup ? selectedGroup.name : "Select group";
  const isEditing = formMode && formMode !== "add";

  function toggleDay(d) {
    setFormDays((days) => (days.includes(d) ? days.filter((x) => x !== d) : [...days, d]));
  }

  function startAdd() {
    setFormName("");
    setFormDays([]);
    setFormMode("add");
  }

  function startEdit(g) {
    setFormName(g.name);
    setFormDays(g.scheduleDays || []);
    setFormMode(g.id);
  }

  function handleSave() {
    if (!formName.trim()) return;
    if (isEditing) {
      onUpdateGroup(formMode, formName, formDays);
    } else {
      onAddGroup(formName, formDays);
    }
    setFormMode(null);
    setOpen(false);
  }

  function closeAll() {
    setOpen(false);
    setFormMode(null);
  }

  return (
    <div style={{ position: "relative" }}>
      <button
        onClick={() => setOpen((o) => !o)}
        title={triggerTitle}
        style={
          asLogo
            ? {
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                border: "none",
                background: "#2F5D50",
                borderRadius: 7,
                width: 30,
                height: 30,
                flexShrink: 0,
              }
            : {
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                border: "1px solid #DAD6CC",
                background: "#FFFFFF",
                borderRadius: 7,
                width: 34,
                height: 34,
                flexShrink: 0,
              }
        }
      >
        <User size={asLogo ? 15 : 16} color={asLogo ? "#F7F5F0" : "#5C574C"} />
      </button>

      {open && (
        <>
          <div onClick={closeAll} style={{ position: "fixed", inset: 0, zIndex: 30 }} />
          <div
            style={{
              position: "absolute",
              top: "calc(100% + 4px)",
              left: 0,
              background: "#FFFFFF",
              border: "1px solid #DAD6CC",
              borderRadius: 8,
              boxShadow: "0 8px 20px rgba(28,35,33,0.12)",
              width: 340,
              maxWidth: "calc(100vw - 24px)",
              maxHeight: "75vh",
              overflowY: "auto",
              zIndex: 31,
              overflow: "hidden",
            }}
          >
            {!formMode ? (
              <>
                <div style={{ background: "#F1EEE6", borderBottom: "1px solid #DAD6CC", padding: "8px 8px 6px" }}>
                  <div className="mono" style={{ fontSize: 10, color: "#7A756A", textTransform: "uppercase", letterSpacing: 0.5, padding: "0 4px 5px" }}>
                    Today · {WEEKDAY_ABBR[todayDow]}
                  </div>
                  {todayGroups.length === 0 ? (
                    <div style={{ fontSize: 12.5, color: "#9B968A", padding: "2px 4px 4px" }}>No classes today</div>
                  ) : (
                    todayGroups.map((g) => (
                      <button
                        key={g.id}
                        onClick={() => {
                          onChange(g.id);
                          setOpen(false);
                        }}
                        style={{
                          display: "flex",
                          alignItems: "flex-start",
                          gap: 10,
                          width: "100%",
                          textAlign: "left",
                          border: "1px solid #DAD6CC",
                          background: g.id === value ? "#E7EFEA" : "#FFFFFF",
                          borderRadius: 6,
                          padding: "7px 10px",
                          marginBottom: 4,
                        }}
                      >
                        <DaysCol days={g.scheduleDays} />
                        <span style={nameStyle}>{g.name}</span>
                      </button>
                    ))
                  )}
                </div>
                <button
                  onClick={() => {
                    onChange("all");
                    setOpen(false);
                  }}
                  style={{
                    display: "block",
                    width: "100%",
                    textAlign: "left",
                    border: "none",
                    borderBottom: "1px solid #EFEBE1",
                    background: value === "all" ? "#E7EFEA" : "transparent",
                    padding: "9px 12px",
                    fontSize: 13,
                    fontWeight: 600,
                    color: "#1C2321",
                  }}
                >
                  All students
                </button>
                {groups.map((g) => (
                  <div
                    key={g.id}
                    className="rowhover"
                    style={{
                      display: "flex",
                      alignItems: "center",
                      background: g.id === value ? "#E7EFEA" : "transparent",
                    }}
                  >
                    <button
                      onClick={() => {
                        onChange(g.id);
                        setOpen(false);
                      }}
                      style={{
                        flex: 1,
                        minWidth: 0,
                        display: "flex",
                        alignItems: "flex-start",
                        gap: 10,
                        textAlign: "left",
                        border: "none",
                        background: "transparent",
                        padding: "9px 12px",
                      }}
                    >
                      <DaysCol days={g.scheduleDays} />
                      <span style={nameStyle}>{g.name}</span>
                    </button>
                    {onUpdateGroup && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          startEdit(g);
                        }}
                        title="Edit group"
                        style={{ border: "none", background: "transparent", padding: "9px 10px", display: "flex" }}
                      >
                        <Pencil size={12} color="#9B968A" />
                      </button>
                    )}
                  </div>
                ))}
                {onAddGroup && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      startAdd();
                    }}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                      width: "100%",
                      textAlign: "left",
                      border: "none",
                      borderTop: "1px solid #EFEBE1",
                      background: "transparent",
                      padding: "9px 12px",
                      fontSize: 13,
                      fontWeight: 600,
                      color: "#2F5D50",
                    }}
                  >
                    <Plus size={13} />
                    Add group
                  </button>
                )}
              </>
            ) : (
              <div style={{ padding: 12 }} onClick={(e) => e.stopPropagation()}>
                <div style={{ fontSize: 10.5, color: "#9B968A", textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 6 }}>
                  {isEditing ? "Edit group" : "New group"}
                </div>
                <input
                  autoFocus
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="Group name"
                  style={{
                    width: "100%",
                    border: "1px solid #DAD6CC",
                    borderRadius: 6,
                    padding: "7px 9px",
                    fontSize: 13,
                    fontFamily: "inherit",
                    marginBottom: 8,
                  }}
                />
                <div style={{ fontSize: 10.5, color: "#9B968A", marginBottom: 5 }}>Meets on</div>
                <div style={{ display: "flex", gap: 4, marginBottom: 10, flexWrap: "wrap" }}>
                  {WEEKDAY_TOGGLES.map((d) => (
                    <button
                      key={d}
                      onClick={() => toggleDay(d)}
                      style={{
                        border: "none",
                        borderRadius: 5,
                        width: 30,
                        height: 26,
                        fontSize: 10.5,
                        fontWeight: 600,
                        background: formDays.includes(d) ? "#2F5D50" : "#EFEBE1",
                        color: formDays.includes(d) ? "#F7F5F0" : "#5C574C",
                      }}
                    >
                      {WEEKDAY_ABBR[d].slice(0, 2)}
                    </button>
                  ))}
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  <button
                    onClick={handleSave}
                    style={{
                      flex: 1,
                      border: "none",
                      background: "#2F5D50",
                      color: "#F7F5F0",
                      padding: "8px 10px",
                      borderRadius: 6,
                      fontSize: 12.5,
                      fontWeight: 600,
                    }}
                  >
                    {isEditing ? "Save changes" : "Create"}
                  </button>
                  <button
                    onClick={() => setFormMode(null)}
                    style={{
                      border: "1px solid #DAD6CC",
                      background: "#FFFFFF",
                      color: "#5C574C",
                      padding: "8px 12px",
                      borderRadius: 6,
                      fontSize: 12.5,
                      fontWeight: 600,
                    }}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
