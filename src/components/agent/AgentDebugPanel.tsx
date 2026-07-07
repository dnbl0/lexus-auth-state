import { useEffect, useState } from "react";
import { bus } from "../../lib/agents/setup";
import { useFlyout } from "../../flyout/FlyoutProvider";

export function AgentDebugPanel() {
  const [events, setEvents] = useState<any[]>([]);
  const flyout = useFlyout();

  useEffect(() => {
    const unsub = bus.on((e) => {
      setEvents((prev) => [e, ...prev].slice(0, 200));
    });
    return unsub;
  }, []);

  return (
    <div style={{ padding: 12, borderTop: "1px solid rgba(255,255,255,0.04)", fontSize: 12 }}>
      <h4 style={{ margin: "0 0 8px 0" }}>DEV — Agent debug</h4>
      <div style={{ display: "flex", gap: 12 }}>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 600, marginBottom: 6 }}>Recent events</div>
          <div style={{ maxHeight: 160, overflow: "auto", background: "rgba(0,0,0,0.4)", padding: 8, borderRadius: 6 }}>
            {events.length === 0 && <div style={{ color: "#999" }}>No events yet</div>}
            {events.map((e, i) => (
              <div key={i} style={{ padding: "6px 0", borderBottom: "1px solid rgba(255,255,255,0.02)" }}>
                <div style={{ color: "#ccc" }}><strong>{e.type}</strong> — {e.task?.type}</div>
                {e.result && <div style={{ color: e.result.ok ? "#9f9" : "#f99" }}>{String(e.result.ok)}</div>}
              </div>
            ))}
          </div>
        </div>

        <div style={{ width: 260 }}>
          <div style={{ fontWeight: 600, marginBottom: 6 }}>Persisted bookings</div>
          <div style={{ maxHeight: 160, overflow: "auto", background: "rgba(0,0,0,0.4)", padding: 8, borderRadius: 6 }}>
            {flyout.bookings.length === 0 && <div style={{ color: "#999" }}>No bookings</div>}
            {flyout.bookings.map((b) => (
              <div key={b.id} style={{ padding: "6px 0", borderBottom: "1px solid rgba(255,255,255,0.02)" }}>
                <div style={{ color: "#fff" }}><strong>{b.title}</strong></div>
                <div style={{ color: "#ccc", fontSize: 11 }}>{b.when} · {b.detail}</div>
                {b.provenance && <div style={{ color: "#9cf", fontSize: 11 }}>source: {b.provenance}</div>}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
