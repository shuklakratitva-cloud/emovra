import { useCallback, useEffect, useState } from "react";
import { API_BASE } from "../config/api.js";

const KIND = {
  degree: "Psychology degree / diploma",
  course: "Psychology course",
  counselling: "Counselling / listening training",
  "first-aid": "Mental health first aid",
  other: "Other",
};
const LANG = { en: "English", hi: "Hindi", hinglish: "Hinglish" };
const C = { ink: "#2F3A2C", soft: "#5B6656", deep: "#3A5230", line: "#CCCEB0", paper: "#F6F3E1", red: "#B42318" };

/**
 * Admin: people who applied on the volunteer website. Open their certificate,
 * then approve (their account becomes a volunteer) or reject with a note
 * they will see.
 */
export default function VolunteerApplications({ token }) {
  const [tab, setTab] = useState("PENDING");
  const [data, setData] = useState({ applications: [], counts: {} });
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [rejecting, setRejecting] = useState(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(null);

  const call = useCallback(
    (path, opts = {}) =>
      fetch(`${API_BASE}/volunteer-apply${path}`, {
        ...opts,
        headers: { Authorization: "Bearer " + token, ...(opts.body ? { "Content-Type": "application/json" } : {}) },
      }),
    [token]
  );

  const load = useCallback(async () => {
    try {
      const res = await call(`/admin?status=${tab}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.msg || json.message || "Could not load applications");
      setData(json);
      setErr("");
    } catch (e) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  }, [call, tab]);

  useEffect(() => {
    load();
  }, [load]);

  async function openCertificate(a) {
    // The file needs the admin token, so fetch it and open the bytes in a new tab.
    const win = window.open("", "_blank");
    try {
      const res = await call(`/admin/${a._id}/certificate`);
      if (!res.ok) throw new Error("Could not open the file");
      const url = URL.createObjectURL(await res.blob());
      if (win) win.location.replace(url);
      else window.open(url, "_blank");
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (e) {
      if (win) win.close();
      setErr(e.message);
    }
  }

  async function decide(a, action) {
    setBusy(a._id);
    try {
      const res = await call(`/admin/${a._id}/${action}`, { method: "POST", body: JSON.stringify({ note: action === "reject" ? note : "" }) });
      const json = await res.json();
      if (!res.ok) throw new Error(json.msg || "Could not save");
      setRejecting(null);
      setNote("");
      await load();
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(null);
    }
  }

  const pill = (id, label) => {
    const on = tab === id;
    return (
      <button
        key={id}
        onClick={() => { setTab(id); setLoading(true); }}
        style={{ padding: "6px 14px", borderRadius: 20, border: `1px solid ${C.deep}`, background: on ? C.deep : "transparent", color: on ? "#FFFDF6" : C.deep, fontWeight: 700, cursor: "pointer" }}
      >
        {label} ({data.counts?.[id] || 0})
      </button>
    );
  };

  return (
    <section style={{ background: "#FFFFFF", border: `1px solid ${C.line}`, borderRadius: 14, padding: 20, marginTop: 20, color: C.ink }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
        <h2 style={{ margin: 0, fontSize: 18, color: C.deep }}>🤝 Volunteer applications</h2>
        <a href="https://emovra-volunteers.shuklakratitva.workers.dev" target="_blank" rel="noreferrer" style={{ fontSize: 13, color: C.deep }}>Open volunteer site ↗</a>
      </div>
      <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
        {pill("PENDING", "Waiting")}
        {pill("APPROVED", "Approved")}
        {pill("REJECTED", "Rejected")}
      </div>

      {err && <p style={{ color: C.red, fontSize: 14 }}>{err}</p>}
      {loading && <p style={{ color: C.soft, fontSize: 14 }}>Loading…</p>}
      {!loading && data.applications.length === 0 && (
        <p style={{ color: C.soft, fontSize: 14, marginBottom: 0 }}>Nothing here.</p>
      )}

      {data.applications.map((a) => (
        <div key={a._id} style={{ border: `1px solid ${C.line}`, borderLeft: `6px solid ${a.status === "APPROVED" ? C.deep : a.status === "REJECTED" ? C.red : "#C9A227"}`, borderRadius: 12, padding: 14, marginTop: 12, background: "#FFFDF6" }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
            <div>
              <b style={{ fontSize: 16 }}>{a.name}</b>
              <div style={{ fontSize: 13, color: C.soft }}>
                {a.email}{a.phone ? ` · ${a.phone}` : ""}{a.city ? ` · ${a.city}` : ""} · applied {new Date(a.createdAt).toLocaleDateString()}
              </div>
            </div>
            <button onClick={() => openCertificate(a)} style={{ background: C.paper, border: `1px solid ${C.deep}`, color: C.deep, borderRadius: 8, padding: "6px 12px", cursor: "pointer", fontWeight: 600, height: 34 }}>
              📄 Open certificate
            </button>
          </div>
          <div style={{ fontSize: 14, marginTop: 10, display: "grid", gap: 4 }}>
            <div><b>Certificate:</b> {KIND[a.qualification] || a.qualification} — {a.qualificationTitle}{a.issuedBy ? `, ${a.issuedBy}` : ""}</div>
            <div><b>Languages:</b> {(a.languages || []).map((l) => LANG[l] || l).join(", ") || "—"} · <b>Hours/week:</b> {a.hoursPerWeek || "—"}</div>
            {a.about && <div><b>Experience:</b> {a.about}</div>}
            {a.whyJoin && <div><b>Why:</b> {a.whyJoin}</div>}
            {a.reviewNote && <div style={{ color: C.soft }}><b>Note sent:</b> {a.reviewNote}</div>}
          </div>

          {rejecting === a._id ? (
            <div style={{ marginTop: 12 }}>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={500}
                placeholder="What should they fix? They will see this."
                style={{ width: "100%", minHeight: 70, borderRadius: 8, border: `1px solid ${C.line}`, padding: 8, fontFamily: "inherit" }}
              />
              <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                <button disabled={!note.trim() || busy === a._id} onClick={() => decide(a, "reject")} style={{ background: C.red, color: "#fff", border: 0, borderRadius: 8, padding: "8px 14px", fontWeight: 700, cursor: "pointer" }}>Send rejection</button>
                <button onClick={() => { setRejecting(null); setNote(""); }} style={{ background: "transparent", border: `1px solid ${C.line}`, borderRadius: 8, padding: "8px 14px", cursor: "pointer" }}>Cancel</button>
              </div>
            </div>
          ) : (
            <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
              {a.status !== "APPROVED" && (
                <button disabled={busy === a._id} onClick={() => decide(a, "approve")} style={{ background: C.deep, color: "#FFFDF6", border: 0, borderRadius: 8, padding: "8px 14px", fontWeight: 700, cursor: "pointer" }}>✓ Approve</button>
              )}
              <button disabled={busy === a._id} onClick={() => { setRejecting(a._id); setNote(""); }} style={{ background: "transparent", color: C.red, border: `1px solid ${C.red}`, borderRadius: 8, padding: "8px 14px", fontWeight: 700, cursor: "pointer" }}>
                {a.status === "APPROVED" ? "Remove as volunteer" : "Reject"}
              </button>
            </div>
          )}
        </div>
      ))}
    </section>
  );
}
