import { useCallback, useEffect, useState } from "react";
import { api } from "../api.js";
import Chat from "./Chat.jsx";
import { SURFACE, LANG } from "../labels.js";

function ago(date) {
  const s = Math.max(0, Math.round((Date.now() - new Date(date).getTime()) / 1000));
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return `${Math.floor(s / 86400)} d ago`;
}

/** mm:ss left until dueAt, or how late it is. Re-renders every second. */
function Countdown({ dueAt }) {
  const [, tick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => tick((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, []);
  if (!dueAt) return null;
  const ms = new Date(dueAt).getTime() - Date.now();
  const late = ms < 0;
  const t = Math.abs(Math.round(ms / 1000));
  const mm = String(Math.floor(t / 60)).padStart(2, "0");
  const ss = String(t % 60).padStart(2, "0");
  return <span className={`timer ${late ? "late" : ""}`}>{late ? `${mm}:${ss} late` : `${mm}:${ss} left`}</span>;
}

function Level({ level }) {
  return <span className={`tag ${level === "RED" ? "red" : "orange"}`}>{level === "RED" ? "RED · urgent" : "ORANGE"}</span>;
}

const NAV = [
  { id: "queue", label: "Queue", icon: "🗂️" },
  { id: "mine", label: "My tickets", icon: "💬" },
  { id: "guide", label: "How to help", icon: "🌱" },
];

export default function Workspace({ user, role, onSignOut }) {
  const [tab, setTab] = useState("queue");
  const [queue, setQueue] = useState({ open: [], redCount: 0 });
  const [mine, setMine] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [chatId, setChatId] = useState(null);
  const [notice, setNotice] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    try {
      const [q, m] = await Promise.all([api("/volunteer/queue"), api("/volunteer/mine")]);
      setQueue(q);
      setMine(m);
    } catch (e) {
      setNotice({ kind: "err", text: e.message });
    }
  }, []);

  useEffect(() => {
    load();
    api("/volunteer/templates").then(setTemplates).catch(() => {});
    const id = setInterval(load, 15000);
    return () => clearInterval(id);
  }, [load]);

  // Tab title shows waiting tickets so a volunteer notices from another tab.
  useEffect(() => {
    const n = queue.open.length;
    document.title = n ? `(${n}) Emovra Volunteers` : "Emovra Volunteers";
  }, [queue.open.length]);

  const active = mine.filter((t) => t.status === "ACCEPTED");
  const done = mine.filter((t) => t.status === "SENT");

  async function accept(t) {
    setBusyId(t._id);
    setNotice(null);
    try {
      await api(`/volunteer/tickets/${t._id}/accept`, { method: "POST" });
      await load();
      if (t.origin === "student") setChatId(t._id);
      else setTab("mine");
      setNotice({ kind: "ok", text: t.riskLevel === "RED" ? "Ticket taken. The Emovra team has also been alerted, as it always is for RED." : "Ticket taken. The clock has started." });
    } catch (e) {
      setNotice({ kind: "err", text: e.status === 409 ? "Someone else just took that one." : e.message });
      load();
    } finally {
      setBusyId(null);
    }
  }

  async function handBack(t) {
    setBusyId(t._id);
    try {
      await api(`/volunteer/tickets/${t._id}/handback`, { method: "POST" });
      setNotice({ kind: "ok", text: "Handed back to the queue. That's always okay." });
      if (chatId === t._id) setChatId(null);
      load();
    } catch (e) {
      setNotice({ kind: "err", text: e.message });
    } finally {
      setBusyId(null);
    }
  }

  async function send(t, templateKey) {
    if (!templateKey) return;
    setBusyId(t._id);
    try {
      const r = await api(`/volunteer/tickets/${t._id}/send`, { method: "POST", body: { templateKey } });
      setNotice({ kind: "ok", text: r.inWindow ? `Sent in time. +${r.points} points.` : "Sent. It was after the time window, so no points, but it still reached them." });
      if (chatId === t._id) setChatId(null);
      load();
    } catch (e) {
      setNotice({ kind: "err", text: e.message });
    } finally {
      setBusyId(null);
    }
  }

  const chatTicket = chatId && mine.find((t) => t._id === chatId);
  const firstName = (user?.name || "").trim().split(/\s+/)[0];

  return (
    <div className="shell">
      <nav className="nav" aria-label="Volunteer sections">
        <div className="brand">
          <span aria-hidden="true">🌱</span>
          EMOVRA <small>Volunteers</small>
        </div>
        {NAV.map((n) => (
          <button key={n.id} className={tab === n.id && !chatTicket ? "on" : ""} onClick={() => { setTab(n.id); setChatId(null); }}>
            <span aria-hidden="true">{n.icon}</span> {n.label}
            {n.id === "queue" && queue.open.length > 0 && <span className={`count ${queue.redCount ? "red" : ""}`}>{queue.open.length}</span>}
            {n.id === "mine" && active.length > 0 && <span className="count">{active.length}</span>}
          </button>
        ))}
        <div className="spacer" />
        <div className="me">
          Signed in as <b>{firstName || "volunteer"}</b>{role === "admin" ? " (admin)" : ""}
          <br />
          <button className="linkish" style={{ color: "#F2B48C", marginTop: 6 }} onClick={onSignOut}>Sign out</button>
        </div>
      </nav>

      <main className="main">
        {notice && (
          <div className={`alert ${notice.kind}`} role="status" onClick={() => setNotice(null)}>
            {notice.text}
          </div>
        )}

        {chatTicket ? (
          <Chat
            ticket={chatTicket}
            templates={templates}
            busy={busyId === chatTicket._id}
            onBack={() => setChatId(null)}
            onHandBack={() => handBack(chatTicket)}
            onSend={(key) => send(chatTicket, key)}
            onEscalated={() => { setChatId(null); setNotice({ kind: "ok", text: "Passed to the Emovra team. Thank you for flagging it." }); load(); }}
            Countdown={Countdown}
            Level={Level}
          />
        ) : tab === "queue" ? (
          <>
            <div className="main-head">
              <div>
                <h1>Hi {firstName || "there"}</h1>
                <p className="muted" style={{ margin: "6px 0 0" }}>Students waiting for someone. Urgent ones are at the top. This list refreshes by itself.</p>
              </div>
              <button className="btn ghost small" onClick={load}>Refresh</button>
            </div>
            <div className="stats">
              <div className="stat"><b>{queue.open.length}</b><span className="small muted">waiting</span></div>
              <div className={`stat ${queue.redCount ? "red" : ""}`}><b>{queue.redCount}</b><span className="small muted">urgent (RED)</span></div>
              <div className="stat"><b>{active.length}</b><span className="small muted">with you now</span></div>
            </div>
            {queue.open.length === 0 ? (
              <div className="card empty">
                <img src="/stickers/smiley-star.webp" alt="" />
                <h3 className="serif" style={{ fontSize: 26 }}>No one is waiting</h3>
                <p className="muted small">Keep this tab open. New tickets show up here and in the tab title.</p>
              </div>
            ) : (
              <div className="tickets">
                {queue.open.map((t) => (
                  <div key={t._id} className={`ticket ${t.riskLevel}`}>
                    <div>
                      <div className="meta">
                        <Level level={t.riskLevel} />
                        <span className="tag plain">{LANG[t.lang] || t.lang}</span>
                        <span className="small muted">waiting {ago(t.createdAt)}</span>
                      </div>
                      <div className="what">{SURFACE[t.surface] || "Flagged by the app"}</div>
                      <div className="small muted">
                        {t.origin === "student" ? "They pressed “Talk to a volunteer”. You'll chat with them." : "You'll send one ready-made resource. You won't see what they wrote."}
                        {t.riskLevel === "RED" && " You have 5 minutes once you take it."}
                      </div>
                    </div>
                    <div className="actions">
                      <button className={`btn ${t.riskLevel === "RED" ? "red" : ""}`} disabled={busyId === t._id} onClick={() => accept(t)}>
                        {busyId === t._id ? "Taking…" : "Take this"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        ) : tab === "mine" ? (
          <>
            <div className="main-head">
              <div>
                <h1>My tickets</h1>
                <p className="muted" style={{ margin: "6px 0 0" }}>Tickets you took. Finish each one by sending a resource, or hand it back.</p>
              </div>
            </div>
            {active.length === 0 && (
              <div className="card empty">
                <img src="/stickers/white-hibiscus.webp" alt="" />
                <h3 className="serif" style={{ fontSize: 26 }}>Nothing with you right now</h3>
                <button className="btn small" onClick={() => setTab("queue")}>Go to the queue</button>
              </div>
            )}
            <div className="tickets">
              {active.map((t) => (
                <MyTicket key={t._id} t={t} templates={templates} busy={busyId === t._id}
                  onChat={() => setChatId(t._id)} onHandBack={() => handBack(t)} onSend={(k) => send(t, k)} />
              ))}
            </div>
            {done.length > 0 && (
              <>
                <h3 style={{ margin: "28px 0 10px" }}>Finished</h3>
                <div className="tickets">
                  {done.map((t) => (
                    <div key={t._id} className={`ticket ${t.riskLevel}`} style={{ opacity: 0.75 }}>
                      <div className="meta">
                        <Level level={t.riskLevel} />
                        <span className="small">{SURFACE[t.surface]}</span>
                        <span className="tag green">Sent: {templates.find((x) => x.key === t.templateKey)?.label || t.templateKey}</span>
                      </div>
                      <span className="small muted">{ago(t.acceptedAt)}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </>
        ) : (
          <Guide />
        )}
      </main>
    </div>
  );
}

function MyTicket({ t, templates, busy, onChat, onHandBack, onSend }) {
  const [pick, setPick] = useState("");
  const usable = templates.filter((x) => !x.lang || x.lang.includes(t.lang));
  return (
    <div className={`ticket ${t.riskLevel}`} style={{ alignItems: "flex-start" }}>
      <div style={{ flex: "1 1 260px" }}>
        <div className="meta">
          <Level level={t.riskLevel} />
          <span className="tag plain">{LANG[t.lang] || t.lang}</span>
          <Countdown dueAt={t.dueAt} />
        </div>
        <div className="what">{SURFACE[t.surface] || "Flagged by the app"}</div>
        {t.origin === "student" && (
          <button className="btn small" style={{ marginTop: 10 }} onClick={onChat}>Open chat</button>
        )}
      </div>
      <div style={{ flex: "1 1 280px", display: "grid", gap: 8 }}>
        <label className="small" htmlFor={`tpl-${t._id}`} style={{ fontWeight: 600 }}>Finish by sending a resource</label>
        <div style={{ display: "flex", gap: 8 }}>
          <select id={`tpl-${t._id}`} className="select" value={pick} onChange={(e) => setPick(e.target.value)}>
            <option value="">Choose a resource…</option>
            {usable.map((x) => <option key={x.key} value={x.key}>{x.label}</option>)}
          </select>
          <button className="btn" disabled={!pick || busy} onClick={() => onSend(pick)}>Send</button>
        </div>
        <button className="linkish small" style={{ justifySelf: "start" }} disabled={busy} onClick={onHandBack}>Hand back to the queue</button>
      </div>
    </div>
  );
}

function Guide() {
  return (
    <>
      <div className="main-head"><h1>How to help</h1></div>
      <div className="card">
        <ol className="rules">
          <li><b>Listen first.</b> Let them say it in their own words. Short replies, no lectures.</li>
          <li><b>Never ask who they are.</b> No names, school, class, phone numbers, Instagram or meeting up. The chat blocks these, and blocked attempts are logged.</li>
          <li><b>Don't promise secrecy.</b> If someone is in danger, the Emovra team has to know.</li>
          <li><b>Danger right now?</b> Share Tele-MANAS <b>14416</b> or Kiran <b>1800-599-0019</b>, then press <b>“Pass to the team”</b> in the chat.</li>
          <li><b>RED tickets</b> are urgent: you have 5 minutes. The Emovra team is always alerted too, so you're never handling it alone.</li>
          <li><b>Not okay to continue?</b> Hand the ticket back. It's never counted against you.</li>
          <li><b>Look after yourself.</b> If something you read stays with you, talk to the volunteer coordinator.</li>
        </ol>
      </div>
    </>
  );
}
