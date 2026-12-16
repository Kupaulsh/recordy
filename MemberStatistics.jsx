import { StatTile } from "./StatDisplay";
import { STATUS, rate } from "../lib/schedule";

export default function MemberStatistics({ enrollments }) {
  if (!enrollments || enrollments.length === 0) return null;

  const overallVals = enrollments.flatMap(({ member }) => Object.values(member.records));
  const overallRate = overallVals.length ? Math.round((overallVals.filter((v) => v === "present").length / overallVals.length) * 100) : 0;

  return (
    <div className="main-col" style={{ flex: 1 }}>
      <div style={{ marginBottom: 18 }}>
        <h1 className="disp" style={{ fontSize: 24, fontWeight: 700, margin: 0, letterSpacing: -0.4 }}>
          Statistics
        </h1>
      </div>

      <div className="stat-tiles" style={{ marginBottom: 22 }}>
        <StatTile label="Classes" value={enrollments.length} color="#1C2321" bg="#EFEBE1" />
        <StatTile label="Overall attendance" value={`${overallRate}%`} color="#2F5D50" bg="#E7EFEA" />
      </div>

      {enrollments.map(({ group, member }) => {
        const vals = Object.values(member.records);
        const present = vals.filter((v) => v === "present").length;
        const late = vals.filter((v) => v === "late").length;
        const absent = vals.filter((v) => v === "absent").length;

        return (
          <div key={group.id} style={{ background: "#FFFFFF", border: "1px solid #DAD6CC", borderRadius: 10, padding: 18, marginBottom: 16 }}>
            <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginBottom: 4, flexWrap: "wrap" }}>
              <span className="disp" style={{ fontSize: 16, fontWeight: 700 }}>
                {group.name}
              </span>
              {group.schedule && (
                <span className="mono" style={{ fontSize: 11, color: "#7A9E8E" }}>
                  {group.schedule}
                </span>
              )}
            </div>

            <div style={{ display: "flex", alignItems: "baseline", gap: 8, margin: "10px 0 14px" }}>
              <span className="disp" style={{ fontSize: 30, fontWeight: 700, color: "#2F5D50" }}>
                {rate(member.records)}%
              </span>
              <span style={{ fontSize: 12.5, color: "#7A756A" }}>attendance rate</span>
            </div>

            <div className="stat-tiles">
              <StatTile label="Present" value={present} color={STATUS.present.color} bg={STATUS.present.bg} />
              <StatTile label="Late" value={late} color={STATUS.late.color} bg={STATUS.late.bg} />
              <StatTile label="Absent" value={absent} color={STATUS.absent.color} bg={STATUS.absent.bg} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
