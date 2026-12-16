export default function Modal({ title, onClose, children, maxWidth = 480 }) {
  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(28,35,33,0.45)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 20,
        zIndex: 100,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: "#F7F5F0",
          borderRadius: 14,
          width: "100%",
          maxWidth,
          maxHeight: "85vh",
          overflow: "auto",
          padding: 22,
          boxShadow: "0 16px 40px rgba(28,35,33,0.25)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
          <span className="disp" style={{ fontSize: 19, fontWeight: 700 }}>
            {title}
          </span>
          <button
            onClick={onClose}
            style={{
              border: "none",
              background: "#EFEBE1",
              borderRadius: 6,
              padding: "5px 10px",
              fontSize: 11.5,
              color: "#5C574C",
              fontWeight: 600,
            }}
          >
            Close
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
