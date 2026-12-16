import { getAllStudents } from "../lib/students";

export default function StudentPicker({ groups, onSelect }) {
  const allStudents = getAllStudents(groups);

  return (
    <div className="main-col" style={{ flex: 1, display: "flex", justifyContent: "center" }}>
      <div style={{ width: "100%", maxWidth: 420 }}>
        <h1 className="disp" style={{ fontSize: 22, fontWeight: 700, textAlign: "center", margin: "0 0 4px" }}>
          Who are you?
        </h1>
        <p style={{ fontSize: 13, color: "#7A756A", textAlign: "center", margin: "0 0 20px" }}>
          Select your name to see your record and calendar.
        </p>
        <div style={{ border: "1px solid #DAD6CC", borderRadius: 10, overflow: "hidden", background: "#FFFFFF" }}>
          {allStudents.length === 0 && (
            <div style={{ padding: 20, textAlign: "center", fontSize: 13, color: "#9B968A" }}>
              No students have been added yet. Check back once your admin sets things up.
            </div>
          )}
          {allStudents.map((m, i) => (
            <button
              key={m.id}
              onClick={() => onSelect(m.id)}
              className="rowhover"
              style={{
                width: "100%",
                textAlign: "left",
                border: "none",
                background: "transparent",
                padding: "12px 16px",
                borderBottom: i === allStudents.length - 1 ? "none" : "1px solid #EFEBE1",
                fontSize: 14,
                fontWeight: 500,
              }}
            >
              {m.name}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
