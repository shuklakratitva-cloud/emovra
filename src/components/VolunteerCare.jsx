import { useCallback, useEffect, useState } from "react";
import { API_BASE } from "../config/api.js";

const C = { ink: "#2F3A2C", soft: "#5B6656", deep: "#3A5230", line: "#CCCEB0", red: "#B42318", peach: "#F2B48C" };
const FEEL = {
  talk: { label: "Wants to talk", color: C.red },
  break: { label: "Took a break", color: "#C2410C" },
  ok: { label: "Okay", color: C.deep },
};

/**
 * Admin: who is on shift right now, and how volunteers said they were after
 * hard tickets. "Wants to talk" stays at the top until someone marks it done.
 */
export default function VolunteerCare({ token }) {
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/volunteer/admin/overview`, { headers: { Authorization: "Bearer " + token } });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || json.msg || "Could not load volunteers");
      setData(json);
      setErr("");
    } catch (e) {
      setErr(e.message);
    }
  }, [token]);

  useEffect(() => {
    load();
    const id = setInterval(load, 60000);
    return () => clearInterval(id);
  }, [load]);

  async function done(id) {
    await fetch(`${API_BASE}/volunteer/admin/checkins/${id}/done`, { method: "POST", headers: { Authorization: "Bearer " + token } });
    load();
  }

  const open = (data?.checkins || []).filter((c) => !c.handled);
  const recent = (data?.checkins || []).filter((c) => c.handled).slice(0, 8);
  const since = (d) => (d ? new Date(d).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "");

  return (
    <section style={{ background: "#FFFFFF", border: `1px solid ${C.line}`, borderRadius: 14, padding: 20, marginTop: 20, color: C.ink }}>
      <h2 style={{ margin: 0, fontSize: 18, color: C.deep }}>🌿 Volunteers right now</h2>
      {err && <p style={{ color: C.red, fontSize: 14 }}>{err}</p>}
      {data && (
        <>
          <p style={{ fontSize: 14, color: C.soft, margin: "6px 0 12px" }}>
            {data.onShift.length} of {data.volunteers} volunteer{data.volunteers === 1 ? "" : "s"} on shift
          </p>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {data.onShift.length === 0 && <span style={{ fontSize: 14, color: C.soft }}>Nobody is on shift.</span>}
            {data.onShift.map((v, i) => (
              <span key={i} style={{ background: "#E6EFDF", color: C.deep, borderRadius: 999, padding: "4px 12px", fontSize: 13, fontWeight: 600 }}>
                {v.name} · since {since(v.since)}
              </span>
            ))}
          </div>

          <h3 style={{ fontSize: 15, margin: "18px 0 8px" }}>Asked to talk {open.length > 0 && <span style={{ background: C.red, color: "#fff", borderRadius: 999, padding: "1px 8px", fontSize: 12 }}>{open.length}</span>}</h3>
          {open.length === 0 && <p style={{ fontSize: 14, color: C.soft, margin: 0 }}>Nobody is waiting for you.</p>}
          {open.map((c) => (
            <div key={c._id} style={{ border: `1px solid ${C.line}`, borderLeft: `6px solid ${C.red}`, borderRadius: 12, padding: 12, marginTop: 8, display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap", background: "#FFFDF6" }}>
              <div>
                <b>{c.name}</b> <span style={{ fontSize: 13, color: C.soft }}>{c.email} · {new Date(c.createdAt).toLocaleString()}</span>
                {c.note && <div style={{ fontSize: 14, marginTop: 4 }}>“{c.note}”</div>}
              </div>
              <button onClick={() => done(c._id)} style={{ background: C.deep, color: "#FFFDF6", border: 0, borderRadius: 8, padding: "8px 14px", fontWeight: 700, cursor: "pointer", height: 36 }}>
                ✓ I reached out
              </button>
            </div>
          ))}

          {recent.length > 0 && (
            <>
              <h3 style={{ fontSize: 15, margin: "18px 0 8px" }}>Recent check-ins</h3>
              <div style={{ display: "grid", gap: 4 }}>
                {recent.map((c) => (
                  <div key={c._id} style={{ fontSize: 13, display: "flex", gap: 8, alignItems: "center" }}>
                    <span style={{ width: 8, height: 8, borderRadius: 4, background: FEEL[c.feeling]?.color }} />
                    <b>{c.name}</b> — {FEEL[c.feeling]?.label} <span style={{ color: C.soft }}>· {new Date(c.createdAt).toLocaleDateString()}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </>
      )}
    </section>
  );
}
