import { useCallback, useEffect, useRef, useState } from "react";
import { API_BASE } from "../config/api.js";

const C = { ink: "#2F3A2C", soft: "#5B6656", deep: "#3A5230", line: "#CCCEB0", red: "#B42318", peach: "#F2B48C", paper: "#FFFDF6" };
const LANG = { en: "English", hi: "Hindi", hinglish: "Hinglish" };
const REASON = {
  personal: "Asked for name / school / number / social media",
  uncomfortable: "Made them uncomfortable",
  rude: "Rude or judgemental",
  other: "Something else",
};
const ago = (d) => {
  if (!d) return "—";
  const m = Math.round((Date.now() - new Date(d).getTime()) / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  return h < 48 ? `${h} h ago` : `${Math.round(h / 24)} days ago`;
};

/**
 * Admin: how each volunteer is doing, and the chats happening right now.
 * "Blocked" counts messages the safety filter stopped (contact details,
 * meeting up, secrecy). A volunteer with many of those is the one to talk to.
 * Live chats can be read here but not written in.
 */
export default function VolunteerActivity({ token }) {
  const [data, setData] = useState(null);
  const [live, setLive] = useState([]);
  const [err, setErr] = useState("");
  const [reading, setReading] = useState(null);
  const [reports, setReports] = useState([]);
  const [summary, setSummary] = useState(null);
  const [busy, setBusy] = useState(null);
  const [mailMsg, setMailMsg] = useState("");

  const post = useCallback(
    async (path, body) => {
      const res = await fetch(`${API_BASE}${path}`, {
        method: "POST",
        headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
        body: JSON.stringify(body || {}),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || json.msg || "Could not save");
      return json;
    },
    [token]
  );

  const get = useCallback(
    async (path) => {
      const res = await fetch(`${API_BASE}${path}`, { headers: { Authorization: "Bearer " + token } });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || json.msg || "Could not load");
      return json;
    },
    [token]
  );

  const load = useCallback(async () => {
    try {
      const [a, l, r, s] = await Promise.all([
        get("/volunteer/admin/activity"),
        get("/volunteer/admin/live"),
        get("/volunteer/admin/reports"),
        get("/volunteer/admin/summary"),
      ]);
      setData(a);
      setLive(l.chats || []);
      setReports(r.reports || []);
      setSummary(s);
      setErr("");
    } catch (e) {
      setErr(e.message);
    }
  }, [get]);

  useEffect(() => {
    load();
    const id = setInterval(load, 30000);
    return () => clearInterval(id);
  }, [load]);

  async function act(fn, key) {
    setBusy(key);
    try { await fn(); await load(); } catch (e) { setErr(e.message); } finally { setBusy(null); }
  }
  const pause = (v) => {
    const note = v.paused ? "" : window.prompt(`Pause ${v.name}? They can't take tickets until you un-pause them.\n\nOptional note they will see:`, "");
    if (note === null) return;
    act(() => post(`/volunteer/admin/volunteers/${v.id}/pause`, { paused: !v.paused, note }), "p" + v.id);
  };
  const remove = (v) => {
    const note = window.prompt(`Remove ${v.name} as a volunteer?\nTheir open tickets go back to the queue. They will see this note:`, "Removed by the Emovra team.");
    if (note === null) return;
    act(() => post(`/volunteer/admin/volunteers/${v.id}/remove`, { note }), "r" + v.id);
  };
  async function mailMe() {
    setMailMsg("Sending…");
    try { const r = await post("/volunteer/admin/summary/send"); setMailMsg(`Sent to ${r.to}.`); } catch (e) { setMailMsg(e.message); }
  }
  const openReports = reports.filter((r) => !r.handled);

  const th = { textAlign: "left", padding: "6px 8px", fontSize: 12, color: C.soft, fontWeight: 700, borderBottom: `1px solid ${C.line}`, whiteSpace: "nowrap" };
  const td = { padding: "8px", fontSize: 14, borderBottom: `1px solid #EEEBD3`, whiteSpace: "nowrap" };

  return (
    <section style={{ background: "#FFFFFF", border: `1px solid ${C.line}`, borderRadius: 14, padding: 20, marginTop: 20, color: C.ink }}>
      {err && <p style={{ color: C.red, fontSize: 14, marginTop: 0 }}>{err}</p>}
      {summary && (
        <div style={{ marginBottom: 24 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <h2 style={{ margin: 0, fontSize: 18, color: C.deep }}>📬 This week <span style={{ fontSize: 13, color: C.soft, fontWeight: 400 }}>· last 7 days · emailed to you every Monday</span></h2>
            <button onClick={mailMe} style={{ background: "transparent", border: `1px solid ${C.deep}`, color: C.deep, borderRadius: 8, padding: "6px 12px", fontWeight: 700, cursor: "pointer" }}>✉ Email it to me now</button>
          </div>
          {mailMsg && <p style={{ fontSize: 13, color: C.soft, margin: "6px 0 0" }}>{mailMsg}</p>}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))", gap: 8, marginTop: 10 }}>
            {[
              ["Tickets in", `${summary.total} (${summary.red} RED)`],
              ["Finished", summary.finished],
              ["Passed to team", summary.passedOn],
              ["Expired", summary.expired, summary.expired > 0],
              ["Avg. time to take", summary.avgMinutesToTake == null ? "—" : `${summary.avgMinutesToTake} min`],
              ["Students said", `👍 ${summary.up} · 👎 ${summary.down}`],
              ["Reports", summary.reports, summary.reports > 0],
              ["Blocked messages", summary.blocked, summary.blocked > 0],
              ["Active volunteers", summary.activeVolunteers],
              ["Applications waiting", summary.waitingApps],
            ].map(([label, value, warn]) => (
              <div key={label} style={{ background: warn ? "#FBE9E5" : "#F6F3E1", borderRadius: 10, padding: "10px 12px" }}>
                <div style={{ fontSize: 20, fontWeight: 700, color: warn ? C.red : C.deep }}>{value}</div>
                <div style={{ fontSize: 12, color: C.soft }}>{label}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      <h2 style={{ margin: "0 0 0", fontSize: 18, color: C.deep }}>
        🚩 Reports from students {openReports.length > 0 && <span style={{ background: C.red, color: "#fff", borderRadius: 999, padding: "1px 8px", fontSize: 12 }}>{openReports.length}</span>}
      </h2>
      {reports.length === 0 && <p style={{ fontSize: 14, color: C.soft, margin: "8px 0 24px" }}>No reports. 🌿</p>}
      <div style={{ display: "grid", gap: 8, margin: "10px 0 24px" }}>
        {reports.slice(0, 12).map((r) => (
          <div key={r._id} style={{ border: `1px solid ${C.line}`, borderLeft: `6px solid ${r.handled ? C.line : C.red}`, borderRadius: 12, padding: 12, background: C.paper, opacity: r.handled ? 0.7 : 1, display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
            <div style={{ fontSize: 14 }}>
              <b>{r.volunteer}</b> <span style={{ color: C.soft, fontSize: 13 }}>{r.volunteerEmail} · {new Date(r.at).toLocaleString()}</span>
              <div>{REASON[r.reason] || r.reason}{r.note && <span style={{ color: C.soft }}> — “{r.note}”</span>}</div>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button onClick={() => setReading({ _id: r.ticketId, volunteer: r.volunteer })} style={{ background: "transparent", border: `1px solid ${C.deep}`, color: C.deep, borderRadius: 8, padding: "6px 12px", fontWeight: 700, cursor: "pointer" }}>Read chat</button>
              {!r.handled && (
                <button disabled={busy === "d" + r._id} onClick={() => act(() => post(`/volunteer/admin/reports/${r._id}/done`), "d" + r._id)} style={{ background: C.deep, color: C.paper, border: 0, borderRadius: 8, padding: "6px 12px", fontWeight: 700, cursor: "pointer" }}>✓ Dealt with</button>
              )}
            </div>
          </div>
        ))}
      </div>

      <h2 style={{ margin: 0, fontSize: 18, color: C.deep }}>💬 Chats happening now</h2>
      {live.length === 0 && <p style={{ fontSize: 14, color: C.soft, margin: "8px 0 0" }}>No chats open right now.</p>}
      <div style={{ display: "grid", gap: 8, marginTop: 10 }}>
        {live.map((c) => (
          <div key={c._id} style={{ border: `1px solid ${C.line}`, borderLeft: `6px solid ${c.riskLevel === "RED" ? C.red : C.peach}`, borderRadius: 12, padding: 12, background: C.paper, display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
            <div style={{ fontSize: 14 }}>
              <b>{c.volunteer}</b> with a student · {c.riskLevel} · {LANG[c.lang] || c.lang}
              <div style={{ fontSize: 13, color: C.soft }}>
                {c.messages} message{c.messages === 1 ? "" : "s"} · last {ago(c.lastMessageAt || c.acceptedAt)}
                {c.crisisWords && <span style={{ color: C.red, fontWeight: 700 }}> · crisis words used</span>}
                {c.blocked > 0 && <span style={{ color: C.red, fontWeight: 700 }}> · {c.blocked} blocked</span>}
              </div>
            </div>
            <button onClick={() => setReading(c)} style={{ background: C.deep, color: C.paper, border: 0, borderRadius: 8, padding: "8px 14px", fontWeight: 700, cursor: "pointer" }}>
              Read chat
            </button>
          </div>
        ))}
      </div>

      <h2 style={{ margin: "26px 0 0", fontSize: 18, color: C.deep }}>📋 Volunteer activity <span style={{ fontSize: 13, color: C.soft, fontWeight: 400 }}>· last 30 days</span></h2>
      {data && data.volunteers.length === 0 && <p style={{ fontSize: 14, color: C.soft }}>No volunteers yet.</p>}
      {data && data.volunteers.length > 0 && (
        <div style={{ overflowX: "auto", marginTop: 10 }}>
          <table style={{ borderCollapse: "collapse", width: "100%" }}>
            <thead>
              <tr>
                <th style={th}>Volunteer</th>
                <th style={th}>Taken</th>
                <th style={th}>Finished</th>
                <th style={th}>Handed back</th>
                <th style={th}>Passed to team</th>
                <th style={th} title="Messages the safety filter stopped">Blocked ⚠</th>
                <th style={th}>Reports 🚩</th>
                <th style={th}>Students said</th>
                <th style={th}>Points</th>
                <th style={th}>Last active</th>
              </tr>
            </thead>
            <tbody>
              {data.volunteers.map((v) => (
                <tr key={v.id} style={{ background: v.blocked >= 3 || v.reports > 0 ? "#FBE9E5" : "transparent", opacity: v.paused ? 0.6 : 1 }}>
                  <td style={td}>
                    <b>{v.name}</b>
                    {v.paused && <span style={{ marginLeft: 6, fontSize: 11, background: C.red, borderRadius: 999, padding: "1px 7px", color: "#fff" }}>paused</span>}
                    {!v.trained && <span style={{ marginLeft: 6, fontSize: 11, background: "#F1EFD9", borderRadius: 999, padding: "1px 7px", color: C.soft }}>training not done</span>}
                    {v.trained && !v.conduct && <span style={{ marginLeft: 6, fontSize: 11, background: "#F1EFD9", borderRadius: 999, padding: "1px 7px", color: C.soft }}>code of conduct not accepted</span>}
                    <div style={{ fontSize: 12, color: C.soft }}>{v.email}</div>
                    {v.role === "volunteer" && (
                      <span style={{ display: "inline-flex", gap: 6, marginTop: 6 }}>
                        <button disabled={busy === "p" + v.id} onClick={() => pause(v)} style={{ background: "transparent", border: `1px solid ${C.line}`, borderRadius: 8, padding: "3px 10px", cursor: "pointer", fontSize: 12, color: C.ink }}>{v.paused ? "Un-pause" : "Pause"}</button>
                        <button disabled={busy === "r" + v.id} onClick={() => remove(v)} style={{ background: "transparent", border: `1px solid ${C.red}`, borderRadius: 8, padding: "3px 10px", cursor: "pointer", fontSize: 12, color: C.red }}>Remove</button>
                      </span>
                    )}
                  </td>
                  <td style={td}>{v.taken}</td>
                  <td style={td}>{v.finished}</td>
                  <td style={td}>{v.handedBack}</td>
                  <td style={td}>{v.passedOn}</td>
                  <td style={{ ...td, color: v.blocked ? C.red : C.ink, fontWeight: v.blocked ? 700 : 400 }}>{v.blocked}</td>
                  <td style={{ ...td, color: v.reports ? C.red : C.ink, fontWeight: v.reports ? 700 : 400 }}>{v.reports || 0}</td>
                  <td style={td}>{v.up + v.down === 0 ? <span style={{ color: C.soft }}>—</span> : <>👍 {v.up} · 👎 {v.down}</>}</td>
                  <td style={td}>{v.points}</td>
                  <td style={{ ...td, color: C.soft }}>{ago(v.lastActive)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p style={{ fontSize: 12, color: C.soft, marginBottom: 0 }}>Rows turn red at 3 blocked messages or any report — worth a conversation with that volunteer. Pause stops them taking tickets; Remove takes the volunteer role away.</p>
        </div>
      )}

      {reading && <ChatReader chat={reading} get={get} onClose={() => setReading(null)} />}
    </section>
  );
}

function ChatReader({ chat, get, onClose }) {
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");
  const endRef = useRef(null);

  useEffect(() => {
    let stop = false;
    const load = async () => {
      try {
        const d = await get(`/messages/${chat._id}`);
        if (!stop) { setData(d); setErr(""); }
      } catch (e) {
        if (!stop) setErr(e.message);
      }
    };
    load();
    const id = setInterval(load, 5000);
    return () => { stop = true; clearInterval(id); };
  }, [chat._id, get]);

  useEffect(() => { endRef.current?.scrollIntoView({ block: "end" }); }, [data?.messages?.length]);

  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(47,58,44,.45)", display: "grid", placeItems: "center", zIndex: 1000, padding: 16 }}>
      <div onClick={(e) => e.stopPropagation()} style={{ background: C.paper, borderRadius: 16, width: "min(560px, 100%)", maxHeight: "82vh", display: "flex", flexDirection: "column", overflow: "hidden", boxShadow: "0 20px 50px rgba(0,0,0,.3)" }}>
        <div style={{ padding: "14px 16px", borderBottom: `1px solid ${C.line}`, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
          <div>
            <b>{chat.volunteer}</b> with a student
            <div style={{ fontSize: 12, color: C.soft }}>Read only · updates every 5 seconds{data && data.status !== "ACCEPTED" ? " · this chat has ended" : ""}</div>
          </div>
          <button onClick={onClose} aria-label="Close" style={{ background: "transparent", border: 0, fontSize: 22, cursor: "pointer", color: C.ink }}>×</button>
        </div>
        {data?.flagged && <div style={{ background: "#FBE9E5", color: C.red, fontSize: 13, padding: "8px 16px", fontWeight: 600 }}>⚠ The student used crisis words in this chat.</div>}
        <div style={{ padding: 16, overflowY: "auto", display: "grid", gap: 8, background: "#F6F3E1" }}>
          {err && <p style={{ color: C.red, fontSize: 14 }}>{err}</p>}
          {!data && !err && <p style={{ color: C.soft, fontSize: 14 }}>Loading…</p>}
          {data && data.messages.length === 0 && <p style={{ color: C.soft, fontSize: 14 }}>No messages yet.</p>}
          {data?.messages.map((m) => (
            <div key={m._id} style={{
              justifySelf: m.from === "system" ? "center" : m.from === "volunteer" ? "end" : "start",
              maxWidth: "80%",
              background: m.from === "system" ? "transparent" : m.from === "volunteer" ? "#DDE6D3" : "#FFFFFF",
              border: m.from === "system" ? "none" : `1px solid ${C.line}`,
              color: m.from === "system" ? C.soft : C.ink,
              fontStyle: m.from === "system" ? "italic" : "normal",
              borderRadius: 12, padding: "8px 12px", fontSize: 14,
            }}>
              <div style={{ fontSize: 11, color: C.soft, fontWeight: 700, marginBottom: 2 }}>{m.from === "volunteer" ? chat.volunteer : m.from === "student" ? "Student" : ""}</div>
              {m.text}
              <div style={{ fontSize: 10, color: C.soft, marginTop: 2, textAlign: "right" }}>{new Date(m.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</div>
            </div>
          ))}
          <div ref={endRef} />
        </div>
      </div>
    </div>
  );
}
