import { useState } from "react";
import Modal from "./Modal";
import { STATUS, STATUS_SYMBOL, rate } from "../lib/schedule";

export default function MemberHome({ enrollments, onSwitch }) {
  const [recordFor, setRecordFor] = useState(null); // groupId whose record modal is open
  if (!enrollments || enrollments.length === 0) return null;
  const studentName = enrollments[0].member.name;
  const openEnrollment = recordFor ? enrollments.find((e) => e.group.id === recordFor) : null;

  return (
    <div style={{ flex: 1, display: "flex", justifyContent: "center", padding: "36px 20px" }}>
      <div style={{ width: "100%", maxWidth: 480 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16, flexWrap: "wrap" }}>
          <span className="disp" style={{ fontSize: 20, fontWeight: 700 }}>
            {studentName}
          </span>
          {onSwitch && (
            <button onClick={onSwitch} style={{ border: "none", background: "transparent", color: "#2F5D50", fontSize: 12, fontWeight: 600, padding: 0 }}>
              Not you? Switch
            </button>
          )}
        </div>

        {enrollments.map(({ group, member }) => (
          <div key={group.id} style={{ background: "#FFFFFF", border: "1px solid #DAD6CC", borderRadius: 12, padding: 22, marginBottom: 16 }}>
            <div className="mono" style={{ fontSize: 11, color: "#7A9E8E", textTransform: "uppercase", letterSpacing: 0.5 }}>
              {group.kind}
            </div>
            <h1 className="disp" style={{ fontSize: 21, fontWeight: 700, margin: "4px 0 2px" }}>
              {group.name}
            </h1>
            {group.schedule && (
              <div className="mono" style={{ fontSize: 11.5, color: "#7A9E8E", marginTop: 4 }}>
                {group.schedule}
              </div>
            )}

            <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginTop: 16 }}>
              <span className="disp" style={{ fontSize: 40, fontWeight: 700, color: "#2F5D50" }}>
                {rate(member.records)}%
              </span>
              <span style={{ fontSize: 13, color: "#7A756A" }}>attendance this term</span>
            </div>

            <button
              onClick={() => setRecordFor(group.id)}
              style={{ marginTop: 18, width: "100%", border: "none", background: "#2F5D50", color: "#F7F5F0", padding: "11px 14px", borderRadius: 8, fontSize: 13.5, fontWeight: 600 }}
            >
              View full record
            </button>
          </div>
        ))}
      </div>

      {openEnrollment && (
        <Modal title={`${openEnrollment.member.name} — Record`} onClose={() => setRecordFor(null)} maxWidth={420}>
          <div style={{ border: "1px solid #EFEBE1", borderRadius: 8, overflow: "hidden" }}>
            {Object.keys(openEnrollment.member.records).sort().length === 0 ? (
              <div style={{ padding: 14, fontSize: 12.5, color: "#9B968A" }}>No sessions recorded yet.</div>
            ) : (
              Object.keys(openEnrollment.member.records)
                .sort()
                .map((d, i) => {
                  const status = openEnrollment.member.records[d];
                  const s = STATUS[status];
                  return (
                    <div
                      key={d}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        padding: "10px 14px",
                        borderTop: i === 0 ? "none" : "1px solid #EFEBE1",
                      }}
                    >
                      <span style={{ fontSize: 14, fontWeight: 500 }}>{d}</span>
                      <div style={{ display: "flex", alignItems: "center", gap: 6, background: s.bg, color: s.color, padding: "4px 10px", borderRadius: 20, fontSize: 12, fontWeight: 600 }}>
                        <span style={{ fontWeight: 700 }}>{STATUS_SYMBOL[status]}</span>
                        {s.label}
                      </div>
                    </div>
                  );
                })
            )}
          </div>
          <p style={{ fontSize: 12, color: "#9B968A", textAlign: "center", marginTop: 14, marginBottom: 0 }}>
            Read-only — only your group admin can change these records.
          </p>
        </Modal>
      )}
    </div>
  );
}
