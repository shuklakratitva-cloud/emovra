import { useCallback, useEffect, useRef, useState } from "react";
import { API_BASE } from "../config/api.js";

const C = { ink: "#2F3A2C", soft: "#5B6656", deep: "#3A5230", line: "#CCCEB0", red: "#B42318", peach: "#F2B48C", paper: "#FFFDF6" };
const LANG = { en: "English", hi: "Hindi", hinglish: "Hinglish" };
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
      const [a, l] = await Promise.all([get("/volunteer/admin/activity"), get("/volunteer/admin/live")]);
      setData(a);
      setLive(l.chats || []);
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

  const th = { textAlign: "left", padding: "6px 8px", fontSize: 12, color: C.soft, fontWeight: 700, borderBottom: `1px solid ${C.line}`, whiteSpace: "nowrap" };
  const td = { padding: "8px", fontSize: 14, borderBottom: `1px solid #EEEBD3`, whiteSpace: "nowrap" };

  return (
    <section style={{ background: "#FFFFFF", border: `1px solid ${C.line}`, borderRadius: 14, padding: 20, marginTop: 20, color: C.ink }}>
      <h2 style={{ margin: 0, fontSize: 18, color: C.deep }}>💬 Chats happening now</h2>
      {err && <p style={{ color: C.red, fontSize: 14 }}>{err}</p>}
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
                <th style={th}>Students said</th>
                <th style={th}>Points</th>
                <th style={th}>Last active</th>
              </tr>
            </thead>
            <tbody>
              {data.volunteers.map((v) => (
                <tr key={v.id} style={{ background: v.blocked >= 3 ? "#FBE9E5" : "transparent" }}>
                  <td style={td}>
                    <b>{v.name}</b>
                    {!v.trained && <span style={{ marginLeft: 6, fontSize: 11, background: "#F1EFD9", borderRadius: 999, padding: "1px 7px", color: C.soft }}>training not done</span>}
                    <div style={{ fontSize: 12, color: C.soft }}>{v.email}</div>
                  </td>
                  <td style={td}>{v.taken}</td>
                  <td style={td}>{v.finished}</td>
                  <td style={td}>{v.handedBack}</td>
                  <td style={td}>{v.passedOn}</td>
                  <td style={{ ...td, color: v.blocked ? C.red : C.ink, fontWeight: v.blocked ? 700 : 400 }}>{v.blocked}</td>
                  <td style={td}>{v.up + v.down === 0 ? <span style={{ color: C.soft }}>—</span> : <>👍 {v.up} · 👎 {v.down}</>}</td>
                  <td style={td}>{v.points}</td>
                  <td style={{ ...td, color: C.soft }}>{ago(v.lastActive)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p style={{ fontSize: 12, color: C.soft, marginBottom: 0 }}>Rows turn red at 3 blocked messages — worth a conversation with that volunteer.</p>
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
