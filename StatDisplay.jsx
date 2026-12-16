export function StatTile({ label, value, color, bg }) {
  return (
    <div style={{ background: bg, borderRadius: 10, padding: "10px 16px", minWidth: 92 }}>
      <div className="disp" style={{ fontSize: 22, fontWeight: 700, color }}>
        {value}
      </div>
      <div style={{ fontSize: 11.5, color: "#5C574C", marginTop: 2 }}>{label}</div>
    </div>
  );
}

export function NameList({ title, people, color, bg, symbol, onPersonClick }) {
  return (
    <div style={{ background: "#FFFFFF", border: "1px solid #DAD6CC", borderRadius: 10, padding: "6px 0" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "10px 14px", borderBottom: "1px solid #EFEBE1" }}>
        <span
          className="mono"
          style={{ color, fontWeight: 700, fontSize: 12, width: 14, textAlign: "center" }}
        >
          {symbol}
        </span>
        <span style={{ fontSize: 13, fontWeight: 600, color }}>{title}</span>
        <span className="mono" style={{ fontSize: 11, color: "#9B968A", marginLeft: "auto" }}>
          {people.length}
        </span>
      </div>
      {people.length === 0 ? (
        <div style={{ padding: "14px", fontSize: 12.5, color: "#9B968A" }}>No one</div>
      ) : (
        people.map((p) => {
          const inner = (
            <>
              <span style={{ fontSize: 13.5 }}>{p.name}</span>
              <span className="mono" style={{ fontSize: 10.5, color: "#9B968A", background: "#F1EEE6", padding: "1px 6px", borderRadius: 4 }}>
                {p.gender}
              </span>
            </>
          );
          const rowStyle = { display: "flex", alignItems: "center", justifyContent: "space-between", padding: "9px 14px", width: "100%" };
          return onPersonClick ? (
            <button key={p.id} onClick={() => onPersonClick(p)} title="Tap to change status" className="rowhover" style={{ ...rowStyle, border: "none", background: "transparent", textAlign: "left" }}>
              {inner}
            </button>
          ) : (
            <div key={p.id} style={rowStyle}>{inner}</div>
          );
        })
      )}
    </div>
  );
}
