import { useState } from "react";
import { Trash2, UserPlus } from "lucide-react";
import Modal from "./Modal";
import StudentDetail from "./StudentDetail";
import { rate } from "../lib/schedule";
import { getAllStudents } from "../lib/students";

export default function Records({ groups, activeGroup, activeGroupId, addStudent, enrollExisting, removeStudent, deleteStudent, updateStudent, cycleStatus }) {
  const [newName, setNewName] = useState("");
  const [newGender, setNewGender] = useState("F");
  const [selected, setSelected] = useState(null); // { id, groupId }
  const [existingOpen, setExistingOpen] = useState(false);
  const [query, setQuery] = useState("");
  const isAll = activeGroupId === "all";

  const enrolledIds = new Set(activeGroup.members.map((m) => m.id));
  const availableExisting = getAllStudents(groups).filter((s) => !enrolledIds.has(s.id));

  function handleAdd() {
    const trimmed = newName.trim();
    if (!trimmed || isAll) return;
    addStudent(activeGroupId, trimmed, newGender);
    setNewName("");
  }

  const visibleMembers = activeGroup.members.filter((m) => m.name.toLowerCase().includes(query.trim().toLowerCase()));

  const selectedStudent = selected
    ? activeGroup.members.find((m) => m.id === selected.id && (m._groupId || activeGroupId) === selected.groupId)
    : null;

  return (
    <div className="main-col" style={{ flex: 1 }}>
      <div style={{ marginBottom: 18 }}>
        <h1 className="disp" style={{ fontSize: 24, fontWeight: 700, margin: 0, letterSpacing: -0.4 }}>
          Records — {activeGroup.name}
        </h1>
        {activeGroup.schedule && (
          <p className="mono" style={{ fontSize: 12, color: "#7A9E8E", margin: "4px 0 0" }}>
            {activeGroup.schedule}
          </p>
        )}
      </div>

      {!isAll && (
        <div
          style={{
            display: "flex",
            gap: 8,
            marginBottom: 18,
            background: "#FFFFFF",
            border: "1px solid #DAD6CC",
            borderRadius: 10,
            padding: 12,
            alignItems: "center",
            flexWrap: "wrap",
          }}
        >
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleAdd()}
            placeholder="New student's name"
            style={{ flex: 1, minWidth: 140, border: "1px solid #DAD6CC", borderRadius: 7, padding: "8px 10px", fontSize: 13.5, fontFamily: "inherit" }}
          />
          <div style={{ display: "flex", background: "#EFEBE1", borderRadius: 7, padding: 3 }}>
            {["F", "M"].map((g) => (
              <button
                key={g}
                onClick={() => setNewGender(g)}
                style={{
                  border: "none",
                  background: newGender === g ? "#1C2321" : "transparent",
                  color: newGender === g ? "#F7F5F0" : "#5C574C",
                  padding: "6px 12px",
                  borderRadius: 5,
                  fontSize: 12.5,
                  fontWeight: 600,
                }}
              >
                {g === "F" ? "Female" : "Male"}
              </button>
            ))}
          </div>
          <button
            onClick={handleAdd}
            style={{
              border: "none",
              background: "#2F5D50",
              color: "#F7F5F0",
              padding: "9px 14px",
              borderRadius: 7,
              fontSize: 13,
              fontWeight: 600,
              display: "flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            <UserPlus size={14} />
            New student
          </button>

          <div style={{ position: "relative" }}>
            <button
              onClick={() => setExistingOpen((o) => !o)}
              style={{ border: "1px solid #DAD6CC", background: "#FFFFFF", color: "#1C2321", padding: "9px 14px", borderRadius: 7, fontSize: 13, fontWeight: 600 }}
            >
              Select existing
            </button>
            {existingOpen && (
              <>
                <div onClick={() => setExistingOpen(false)} style={{ position: "fixed", inset: 0, zIndex: 30 }} />
                <div
                  style={{
                    position: "absolute",
                    top: "calc(100% + 4px)",
                    right: 0,
                    background: "#FFFFFF",
                    border: "1px solid #DAD6CC",
                    borderRadius: 8,
                    boxShadow: "0 8px 20px rgba(28,35,33,0.12)",
                    minWidth: 200,
                    maxHeight: 260,
                    overflowY: "auto",
                    zIndex: 31,
                  }}
                >
                  {availableExisting.length === 0 ? (
                    <div style={{ padding: "10px 12px", fontSize: 12.5, color: "#9B968A" }}>Everyone's already enrolled.</div>
                  ) : (
                    availableExisting.map((s) => (
                      <div key={s.id} className="rowhover" style={{ display: "flex", alignItems: "center" }}>
                        <button
                          onClick={() => {
                            enrollExisting(activeGroupId, s.id);
                            setExistingOpen(false);
                          }}
                          style={{ flex: 1, textAlign: "left", border: "none", background: "transparent", padding: "9px 12px", fontSize: 13, color: "#1C2321" }}
                        >
                          {s.name}
                        </button>
                        {deleteStudent && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              if (window.confirm(`Permanently delete ${s.name}? This removes them from every group and can't be undone.`)) {
                                deleteStudent(s.id);
                              }
                            }}
                            title="Delete permanently"
                            style={{ border: "none", background: "transparent", color: "#B5482F", padding: "9px 10px", display: "flex" }}
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search students"
        style={{ width: "100%", border: "1px solid #DAD6CC", borderRadius: 8, padding: "9px 12px", fontSize: 13.5, fontFamily: "inherit", marginBottom: 10, background: "#FFFFFF" }}
      />

      <div style={{ border: "1px solid #DAD6CC", borderRadius: 10, overflow: "hidden", background: "#FFFFFF" }}>
        {visibleMembers.map((m, i) => {
          const rowGroupId = m._groupId || activeGroupId;
          return (
            <div
              key={`${rowGroupId}-${m.id}`}
              onClick={() => setSelected({ id: m.id, groupId: rowGroupId })}
              className="rowhover"
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                padding: "12px 14px",
                borderBottom: i === visibleMembers.length - 1 ? "none" : "1px solid #EFEBE1",
                cursor: "pointer",
              }}
            >
              <span style={{ flex: 1, fontSize: 14, fontWeight: 500 }}>
                {m.name}
                {m._groupName && (
                  <span className="mono" style={{ fontSize: 10.5, color: "#7A9E8E", marginLeft: 8 }}>
                    {m._groupName}
                  </span>
                )}
              </span>
              <span className="mono" style={{ fontSize: 12, color: "#7A756A", width: 44, textAlign: "center" }}>
                {rate(m.records)}%
              </span>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  if (selected && selected.id === m.id && selected.groupId === rowGroupId) setSelected(null);
                  removeStudent(rowGroupId, m.id);
                }}
                style={{ border: "none", background: "transparent", color: "#B5482F", padding: 6, borderRadius: 6, display: "flex" }}
                title="Remove from this group"
              >
                <Trash2 size={15} />
              </button>
            </div>
          );
        })}
        {activeGroup.members.length > 0 && visibleMembers.length === 0 && (
          <div style={{ padding: 20, textAlign: "center", fontSize: 13, color: "#9B968A" }}>No student matches "{query}".</div>
        )}
        {activeGroup.members.length === 0 && (
          <div style={{ padding: 20, textAlign: "center", fontSize: 13, color: "#9B968A" }}>No students yet — add or select one above.</div>
        )}
      </div>

      {selectedStudent && (
        <Modal title={selectedStudent.name} onClose={() => setSelected(null)} maxWidth={400}>
          <StudentDetail student={selectedStudent} cycleStatus={cycleStatus} updateStudent={updateStudent} groupId={selected.groupId} deleteStudent={deleteStudent} onDeleted={() => setSelected(null)} />
        </Modal>
      )}
    </div>
  );
}
