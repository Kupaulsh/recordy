import { useState } from "react";
import { DAY_MARK_META } from "../lib/schedule";

// Remounted per (group, date) via the `key` the caller passes, so it always
// starts from the current mark instead of needing an effect to resync.
export default function DayMarkEditor({ mark, onSet, onClear, defaultOpen = true }) {
  const [type, setType] = useState(mark?.type || "holiday");
  const [note, setNote] = useState(mark?.note || "");

  return (
    <div style={{ marginTop: mark ? 10 : 8, padding: 12, background: "#F1EEE6", borderRadius: 8 }}>
      <div className="mono" style={{ fontSize: 10.5, color: "#7A756A", textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 6 }}>
        {mark ? "Edit mark" : "Mark this day"}
      </div>
      <div style={{ display: "flex", gap: 6, marginBottom: 8, flexWrap: "wrap" }}>
        {Object.keys(DAY_MARK_META).map((t) => (
          <button
            key={t}
            onClick={() => setType(t)}
            style={{
              border: "none",
              borderRadius: 6,
              padding: "6px 12px",
              fontSize: 12,
              fontWeight: 600,
              background: type === t ? DAY_MARK_META[t].color : "#EFEBE1",
              color: type === t ? "#FFFFFF" : "#5C574C",
            }}
          >
            {DAY_MARK_META[t].label}
          </button>
        ))}
      </div>
      <textarea
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Note (optional) — e.g. Typhoon signal no. 2"
        rows={2}
        style={{ width: "100%", border: "1px solid #DAD6CC", borderRadius: 6, padding: "7px 9px", fontSize: 12.5, fontFamily: "inherit", resize: "vertical" }}
      />
      <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
        <button
          onClick={() => onSet(type, note)}
          style={{ border: "none", background: "#2F5D50", color: "#F7F5F0", padding: "7px 14px", borderRadius: 6, fontSize: 12, fontWeight: 600 }}
        >
          Save
        </button>
        {mark && onClear && (
          <button
            onClick={onClear}
            style={{ border: "1px solid #DAD6CC", background: "#FFFFFF", color: "#B5482F", padding: "7px 14px", borderRadius: 6, fontSize: 12, fontWeight: 600 }}
          >
            Clear mark
          </button>
        )}
      </div>
    </div>
  );
}
