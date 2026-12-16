import { Trash2 } from "lucide-react";
import { STATUS, STATUS_SYMBOL, rate } from "../lib/schedule";

export default function StudentDetail({ student, groupId, cycleStatus, updateStudent, deleteStudent, onDeleted }) {
  const dates = Object.keys(student.records).sort();

  return (
    <div>
      <div style={{ marginBottom: 12 }}>
        <label className="mono" style={{ fontSize: 10.5, color: "#7A756A", textTransform: "uppercase", letterSpacing: 0.5 }}>
          Name
        </label>
        <input
          value={student.name}
          onChange={(e) => updateStudent(groupId, student.id, { name: e.target.value })}
          style={{
            display: "block",
            width: "100%",
            border: "1px solid #DAD6CC",
            borderRadius: 7,
            padding: "8px 10px",
            fontSize: 14,
            fontWeight: 500,
            fontFamily: "inherit",
            marginTop: 4,
          }}
        />
      </div>

      <div style={{ marginBottom: 14 }}>
        <label className="mono" style={{ fontSize: 10.5, color: "#7A756A", textTransform: "uppercase", letterSpacing: 0.5 }}>
          Gender
        </label>
        <div style={{ display: "flex", background: "#EFEBE1", borderRadius: 7, padding: 3, marginTop: 4, width: "fit-content" }}>
          {["F", "M"].map((g) => (
            <button
              key={g}
              onClick={() => updateStudent(groupId, student.id, { gender: g })}
              style={{
                border: "none",
                background: student.gender === g ? "#1C2321" : "transparent",
                color: student.gender === g ? "#F7F5F0" : "#5C574C",
                padding: "6px 14px",
                borderRadius: 5,
                fontSize: 12.5,
                fontWeight: 600,
              }}
            >
              {g === "F" ? "Female" : "Male"}
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: "flex", alignItems: "baseline", gap: 8, margin: "10px 0 16px" }}>
        <span className="disp" style={{ fontSize: 32, fontWeight: 700, color: "#2F5D50" }}>
          {rate(student.records)}%
        </span>
        <span style={{ fontSize: 12.5, color: "#7A756A" }}>attendance rate</span>
      </div>

      <div className="mono" style={{ fontSize: 11, color: "#7A756A", textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 6 }}>
        Full record
      </div>
      <div style={{ border: "1px solid #EFEBE1", borderRadius: 8, overflow: "hidden" }}>
        {dates.length === 0 ? (
          <div style={{ padding: 14, fontSize: 12.5, color: "#9B968A" }}>No sessions recorded yet.</div>
        ) : (
          dates.map((d, i) => {
            const status = student.records[d];
            const s = STATUS[status];
            return (
              <div
                key={d}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "9px 12px",
                  borderTop: i === 0 ? "none" : "1px solid #EFEBE1",
                }}
              >
                <span style={{ fontSize: 13 }}>{d}</span>
                <button
                  onClick={() => cycleStatus(groupId, student.id, d)}
                  title="Click to change"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 5,
                    background: s.bg,
                    color: s.color,
                    border: "none",
                    padding: "3px 9px",
                    borderRadius: 20,
                    fontSize: 11.5,
                    fontWeight: 600,
                  }}
                >
                  <span style={{ fontWeight: 700 }}>{STATUS_SYMBOL[status]}</span>
                  {s.label}
                </button>
              </div>
            );
          })
        )}
      </div>
      <p style={{ fontSize: 11, color: "#9B968A", marginTop: 10, marginBottom: 0 }}>Tap a status pill to change it.</p>
      {deleteStudent && (
        <button
          onClick={async () => {
            if (window.confirm(`Permanently delete ${student.name} from every class? This also erases their attendance records and cannot be undone.`)) {
              await deleteStudent(student.id);
              onDeleted && onDeleted();
            }
          }}
          style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 16, border: "1px solid #E5C4BB", background: "#FBF1EE", color: "#B5482F", padding: "8px 12px", borderRadius: 7, fontSize: 12.5, fontWeight: 600 }}
        >
          <Trash2 size={13} /> Delete student permanently
        </button>
      )}
    </div>
  );
}
