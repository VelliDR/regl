import { signal } from "@preact/signals";
import { IconRefresh, IconX } from "./Icons";

export const pwaNeedRefreshSignal = signal<boolean>(false);

export function PwaPrompt() {
  const needRefresh = pwaNeedRefreshSignal.value;

  return needRefresh ? (
    <div
      role="status"
      aria-live="polite"
      style={{
        position: "fixed",
        bottom: "80px",
        left: "16px",
        right: "16px",
        maxWidth: "488px",
        margin: "0 auto",
        backgroundColor: "var(--bg-elevated)",
        border: "1px solid var(--border-strong)",
        borderRadius: "var(--radius-md)",
        padding: "11px 14px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "10px",
        zIndex: 200,
        boxShadow: "0 8px 24px rgba(0,0,0,0.35)",
      }}
    >
      <span
        style={{
          fontSize: "13px",
          color: "var(--text-primary)",
          display: "inline-flex",
          alignItems: "center",
          gap: "8px",
          fontWeight: "500",
        }}
      >
        <IconRefresh size={16} color="var(--accent-primary)" />
        Yeni sürüm hazır.
      </span>
      <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
        <button
          type="button"
          onClick={() => window.location.reload()}
          style={{
            backgroundColor: "var(--accent-primary)",
            color: "#ffffff",
            border: "none",
            borderRadius: "var(--radius-full)",
            padding: "6px 12px",
            fontSize: "12px",
            fontWeight: "700",
            cursor: "pointer",
          }}
        >
          Yenile
        </button>
        <button
          type="button"
          aria-label="Kapat"
          onClick={() => {
            pwaNeedRefreshSignal.value = false;
          }}
          className="icon-btn"
          style={{ width: "30px", height: "30px", color: "var(--text-muted)" }}
        >
          <IconX size={15} />
        </button>
      </div>
    </div>
  ) : null;
}
