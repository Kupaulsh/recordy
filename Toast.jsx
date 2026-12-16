import { useEffect } from "react";

// Bottom toast for save errors and undo prompts. Auto-dismisses.
export default function Toast({ notice, onDismiss }) {
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(onDismiss, notice.action ? 7000 : 5000);
    return () => clearTimeout(t);
  }, [notice, onDismiss]);

  if (!notice) return null;
  const isError = notice.type === "error";
  return (
    <div
      role="status"
      style={{
        position: "fixed",
        left: 16,
        right: 16,
        bottom: "calc(16px + env(safe-area-inset-bottom))",
        maxWidth: 420,
        margin: "0 auto",
        zIndex: 200,
        display: "flex",
        alignItems: "center",
        gap: 12,
        background: isError ? "#B5482F" : "#1C2321",
        color: "#F7F5F0",
        padding: "11px 14px",
        borderRadius: 10,
        fontSize: 13,
        boxShadow: "0 8px 24px rgba(28,35,33,0.3)",
      }}
    >
      <span style={{ flex: 1, wordBreak: "break-word" }}>{notice.text}</span>
      {notice.action && (
        <button
          onClick={() => {
            notice.action.onClick();
            onDismiss();
          }}
          style={{ border: "none", background: "rgba(255,255,255,0.18)", color: "#FFFFFF", padding: "5px 10px", borderRadius: 6, fontSize: 12.5, fontWeight: 700 }}
        >
          {notice.action.label}
        </button>
      )}
      <button onClick={onDismiss} aria-label="Dismiss" style={{ border: "none", background: "transparent", color: "#F7F5F0", fontSize: 16, lineHeight: 1, padding: 2, opacity: 0.8 }}>
        ×
      </button>
    </div>
  );
}
