import { STATUS, STATUS_SYMBOL } from "../lib/schedule";

// Three-way Present / Late / Absent picker. Tapping the active option clears
// the mark (onChange(null)), so a mistaken entry can be undone.
export default function StatusControl({ value, onChange }) {
  return (
    <div role="group" style={{ display: "flex", gap: 4 }}>
      {["present", "late", "absent"].map((k) => {
        const s = STATUS[k];
        const on = value === k;
        return (
          <button
            key={k}
            aria-pressed={on}
            title={on ? "Tap again to clear" : s.label}
            onClick={() => onChange(on ? null : k)}
            style={{
              flex: 1,
              minWidth: 62,
              border: on ? `1.5px solid ${s.color}` : "1.5px solid transparent",
              background: on ? s.bg : "#F1EEE6",
              color: on ? s.color : "#9B968A",
              padding: "7px 8px",
              borderRadius: 7,
              fontSize: 12,
              fontWeight: 700,
              whiteSpace: "nowrap",
            }}
          >
            {STATUS_SYMBOL[k]} {s.label}
          </button>
        );
      })}
    </div>
  );
}
