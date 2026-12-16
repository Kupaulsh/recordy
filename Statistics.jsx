import { useState } from "react";
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { StatTile } from "./StatDisplay";
import Modal from "./Modal";
import { STATUS } from "../lib/schedule";
import { trendData, studentRateData, studentAbsentRateData } from "../lib/stats";

export default function Statistics({ activeGroup }) {
  if (activeGroup.id === "all") {
    return <AllStudentsStatistics activeGroup={activeGroup} />;
  }

  const trend = trendData(activeGroup);
  const perStudent = studentRateData(activeGroup);
  const perStudentAbsent = studentAbsentRateData(activeGroup);
  const female = activeGroup.members.filter((m) => m.gender === "F").length;
  const male = activeGroup.members.filter((m) => m.gender === "M").length;
  const avgRate = Math.round(perStudent.reduce((s, r) => s + r.rate, 0) / (perStudent.length || 1));
  const allVals = activeGroup.members.flatMap((m) => Object.values(m.records));
  const absentRate = allVals.length ? Math.round((allVals.filter((v) => v === "absent").length / allVals.length) * 100) : 0;

  return (
    <div className="main-col" style={{ flex: 1 }}>
      <div style={{ marginBottom: 18 }}>
        <h1 className="disp" style={{ fontSize: 24, fontWeight: 700, margin: 0, letterSpacing: -0.4 }}>
          Statistics — {activeGroup.name}
        </h1>
        {activeGroup.schedule && (
          <p className="mono" style={{ fontSize: 12, color: "#7A9E8E", margin: "4px 0 0" }}>
            {activeGroup.schedule}
          </p>
        )}
      </div>

      <div className="stat-tiles" style={{ marginBottom: 22 }}>
        <StatTile label="Students" value={activeGroup.members.length} color="#1C2321" bg="#EFEBE1" />
        <StatTile label="Female" value={female} color="#8A4B7A" bg="#F3E7EF" />
        <StatTile label="Male" value={male} color="#2E5A82" bg="#E4EDF3" />
        <StatTile label="Avg. attendance" value={`${avgRate}%`} color="#2F5D50" bg="#E7EFEA" />
        <StatTile label="Absent rate" value={`${absentRate}%`} color={STATUS.absent.color} bg={STATUS.absent.bg} />
      </div>

      {trend.length === 0 ? (
        <p style={{ fontSize: 13, color: "#9B968A" }}>No attendance recorded yet for this group.</p>
      ) : (
        <div style={{ background: "#FFFFFF", border: "1px solid #DAD6CC", borderRadius: 10, padding: 18, marginBottom: 20 }}>
          <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 10, color: "#5C574C" }}>Attendance by day</div>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={trend}>
              <CartesianGrid strokeDasharray="3 3" stroke="#EFEBE1" />
              <XAxis dataKey="date" tick={{ fontSize: 12, fill: "#7A756A" }} axisLine={{ stroke: "#DAD6CC" }} tickLine={false} />
              <YAxis tick={{ fontSize: 12, fill: "#7A756A" }} axisLine={false} tickLine={false} allowDecimals={false} />
              <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid #DAD6CC" }} />
              <Line type="monotone" dataKey="Present" stroke="#2F5D50" strokeWidth={2.5} dot={{ r: 3 }} />
              <Line type="monotone" dataKey="Late" stroke="#C9922A" strokeWidth={2.5} dot={{ r: 3 }} />
              <Line type="monotone" dataKey="Absent" stroke="#B5482F" strokeWidth={2.5} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {activeGroup.members.length > 0 && (
        <>
          <div style={{ background: "#FFFFFF", border: "1px solid #DAD6CC", borderRadius: 10, padding: 18, marginBottom: 20 }}>
            <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 10, color: "#5C574C" }}>Attendance rate by student</div>
            <ResponsiveContainer width="100%" height={Math.max(180, perStudent.length * 42)}>
              <BarChart data={perStudent} layout="vertical" margin={{ left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EFEBE1" horizontal={false} />
                <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 12, fill: "#7A756A" }} axisLine={{ stroke: "#DAD6CC" }} tickLine={false} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 12.5, fill: "#1C2321" }} axisLine={false} tickLine={false} width={80} />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid #DAD6CC" }} formatter={(v) => `${v}%`} />
                <Bar dataKey="rate" fill="#2F5D50" radius={[0, 5, 5, 0]} barSize={16} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div style={{ background: "#FFFFFF", border: "1px solid #DAD6CC", borderRadius: 10, padding: 18 }}>
            <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 10, color: "#5C574C" }}>Absent rate by student</div>
            <ResponsiveContainer width="100%" height={Math.max(180, perStudentAbsent.length * 42)}>
              <BarChart data={perStudentAbsent} layout="vertical" margin={{ left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EFEBE1" horizontal={false} />
                <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 12, fill: "#7A756A" }} axisLine={{ stroke: "#DAD6CC" }} tickLine={false} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 12.5, fill: "#1C2321" }} axisLine={false} tickLine={false} width={80} />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid #DAD6CC" }} formatter={(v) => `${v}%`} />
                <Bar dataKey="rate" fill="#B5482F" radius={[0, 5, 5, 0]} barSize={16} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
    </div>
  );
}

// "All students" mixes members from every group, and a student enrolled in
// more than one class would otherwise show up as a separate bar per class
// (duplicating their name). Instead: one row per real student, and tapping
// it opens their own per-class breakdown in a pop-out.
function AllStudentsStatistics({ activeGroup }) {
  const [selectedId, setSelectedId] = useState(null);

  const studentsMap = new Map();
  for (const m of activeGroup.members) {
    if (!studentsMap.has(m.id)) studentsMap.set(m.id, { id: m.id, name: m.name, gender: m.gender, entries: [] });
    studentsMap.get(m.id).entries.push({ groupId: m._groupId, groupName: m._groupName, records: m.records });
  }
  const students = Array.from(studentsMap.values()).sort((a, b) => a.name.localeCompare(b.name));

  function overallRateOf(student) {
    const vals = student.entries.flatMap((e) => Object.values(e.records));
    return vals.length ? Math.round((vals.filter((v) => v === "present").length / vals.length) * 100) : 0;
  }

  const female = students.filter((s) => s.gender === "F").length;
  const male = students.filter((s) => s.gender === "M").length;
  const avgRate = Math.round(students.reduce((sum, s) => sum + overallRateOf(s), 0) / (students.length || 1));
  const allVals = students.flatMap((s) => s.entries.flatMap((e) => Object.values(e.records)));
  const absentRate = allVals.length ? Math.round((allVals.filter((v) => v === "absent").length / allVals.length) * 100) : 0;

  const selected = selectedId ? students.find((s) => s.id === selectedId) : null;

  return (
    <div className="main-col" style={{ flex: 1 }}>
      <div style={{ marginBottom: 18 }}>
        <h1 className="disp" style={{ fontSize: 24, fontWeight: 700, margin: 0, letterSpacing: -0.4 }}>
          Statistics — All Students
        </h1>
        <p style={{ fontSize: 13, color: "#7A756A", margin: "4px 0 0" }}>Tap a student to see their own data.</p>
      </div>

      <div className="stat-tiles" style={{ marginBottom: 22 }}>
        <StatTile label="Students" value={students.length} color="#1C2321" bg="#EFEBE1" />
        <StatTile label="Female" value={female} color="#8A4B7A" bg="#F3E7EF" />
        <StatTile label="Male" value={male} color="#2E5A82" bg="#E4EDF3" />
        <StatTile label="Avg. attendance" value={`${avgRate}%`} color="#2F5D50" bg="#E7EFEA" />
        <StatTile label="Absent rate" value={`${absentRate}%`} color={STATUS.absent.color} bg={STATUS.absent.bg} />
      </div>

      <div style={{ border: "1px solid #DAD6CC", borderRadius: 10, overflow: "hidden", background: "#FFFFFF" }}>
        {students.length === 0 && (
          <div style={{ padding: 20, textAlign: "center", fontSize: 13, color: "#9B968A" }}>No students yet.</div>
        )}
        {students.map((s, i) => (
          <div
            key={s.id}
            onClick={() => setSelectedId(s.id)}
            className="rowhover"
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              padding: "12px 14px",
              borderBottom: i === students.length - 1 ? "none" : "1px solid #EFEBE1",
              cursor: "pointer",
            }}
          >
            <span style={{ flex: 1, fontSize: 14, fontWeight: 500 }}>{s.name}</span>
            <span className="mono" style={{ fontSize: 11.5, color: "#9B968A" }}>
              {s.entries.length} class{s.entries.length !== 1 ? "es" : ""}
            </span>
            <span className="mono" style={{ fontSize: 13, fontWeight: 600, color: "#2F5D50", width: 44, textAlign: "center" }}>
              {overallRateOf(s)}%
            </span>
          </div>
        ))}
      </div>

      {selected && (
        <Modal title={selected.name} onClose={() => setSelectedId(null)} maxWidth={420}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginBottom: 18 }}>
            <span className="disp" style={{ fontSize: 32, fontWeight: 700, color: "#2F5D50" }}>
              {overallRateOf(selected)}%
            </span>
            <span style={{ fontSize: 12.5, color: "#7A756A" }}>overall attendance</span>
          </div>

          {selected.entries.map((e) => {
            const vals = Object.values(e.records);
            const present = vals.filter((v) => v === "present").length;
            const late = vals.filter((v) => v === "late").length;
            const absent = vals.filter((v) => v === "absent").length;
            const r = vals.length ? Math.round((present / vals.length) * 100) : 0;
            return (
              <div key={e.groupId} style={{ background: "#F7F5F0", borderRadius: 10, padding: 14, marginBottom: 12 }}>
                <div className="disp" style={{ fontSize: 14, fontWeight: 700, marginBottom: 8 }}>
                  {e.groupName}
                </div>
                <div style={{ display: "flex", alignItems: "baseline", gap: 6, marginBottom: 10 }}>
                  <span className="disp" style={{ fontSize: 20, fontWeight: 700, color: "#2F5D50" }}>
                    {r}%
                  </span>
                  <span style={{ fontSize: 11.5, color: "#7A756A" }}>attendance rate</span>
                </div>
                <div className="stat-tiles">
                  <StatTile label="Present" value={present} color={STATUS.present.color} bg={STATUS.present.bg} />
                  <StatTile label="Late" value={late} color={STATUS.late.color} bg={STATUS.late.bg} />
                  <StatTile label="Absent" value={absent} color={STATUS.absent.color} bg={STATUS.absent.bg} />
                </div>
              </div>
            );
          })}
        </Modal>
      )}
    </div>
  );
}
