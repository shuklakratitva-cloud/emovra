import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../api.js";
import Chat from "./Chat.jsx";
import Training from "./Training.jsx";
import Points from "./Points.jsx";
import Certificate from "./Certificate.jsx";
import CheckinModal from "../components/CheckinModal.jsx";
import { alertsState, enableAlerts, chime, notifyNow } from "../alerts.js";
import { SURFACE, LANG } from "../labels.js";
import { useLang, translate, LangToggle } from "../i18n.jsx";

function ago(date) {
  const s = Math.max(0, Math.round((Date.now() - new Date(date).getTime()) / 1000));
  if (s < 60) return translate("just now");
  if (s < 3600) return translate("{n} min ago", { n: Math.floor(s / 60) });
  if (s < 86400) return translate("{n} h ago", { n: Math.floor(s / 3600) });
  return translate("{n} d ago", { n: Math.floor(s / 86400) });
}

/** mm:ss left until dueAt, or how late it is. Re-renders every second. */
function Countdown({ dueAt }) {
  const [, tick] = useState(0);
  const { t: tr } = useLang();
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
  return <span className={`timer ${late ? "late" : ""}`}>{late ? tr("{t} late", { t: `${mm}:${ss}` }) : tr("{t} left", { t: `${mm}:${ss}` })}</span>;
}

function Level({ level }) {
  const { t } = useLang();
  return <span className={`tag ${level === "RED" ? "red" : "orange"}`}>{level === "RED" ? t("RED · urgent") : "ORANGE"}</span>;
}

const NAV = [
  { id: "queue", label: "Queue", icon: "🗂️" },
  { id: "mine", label: "My tickets", icon: "💬" },
  { id: "training", label: "Training", icon: "📘" },
  { id: "points", label: "Points", icon: "⭐" },
  { id: "certificate", label: "Certificate", icon: "🎓" },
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
  const [me, setMe] = useState(null);
  const [alerts, setAlerts] = useState(alertsState());
  const [checkin, setCheckin] = useState(false);
  const { t } = useLang();
  const seen = useRef(null); // ticket ids already in the queue, so only new ones alert
  const meRef = useRef(null);
  useEffect(() => { meRef.current = me; }, [me]);

  const loadMe = useCallback(async () => {
    try { setMe(await api("/volunteer/me")); } catch { /* shown elsewhere */ }
  }, []);

  const load = useCallback(async () => {
    try {
      const [q, m] = await Promise.all([api("/volunteer/queue"), api("/volunteer/mine")]);
      // Alert for tickets that weren't there last time, only while on shift.
      const ids = new Set(q.open.map((t) => t._id));
      if (seen.current && meRef.current?.onShift) {
        const fresh = q.open.filter((t) => !seen.current.has(t._id));
        if (fresh.length) {
          const red = fresh.some((t) => t.riskLevel === "RED");
          chime(red);
          notifyNow(
            red ? translate("RED — someone needs help now") : fresh.length > 1 ? translate("{n} new tickets", { n: fresh.length }) : translate("A student is waiting"),
            red ? translate("You'd have 5 minutes once you take it.") : translate("Open Emovra Volunteers to take it.")
          );
        }
      }
      seen.current = ids;
      setQueue(q);
      setMine(m);
    } catch (e) {
      setNotice({ kind: "err", text: e.message });
    }
  }, []);

  useEffect(() => {
    load();
    loadMe();
    api("/volunteer/templates").then(setTemplates).catch(() => {});
    const id = setInterval(load, 15000);
    return () => clearInterval(id);
  }, [load, loadMe]);

  async function toggleShift() {
    const on = !me?.onShift;
    try {
      await api("/volunteer/shift", { method: "POST", body: { on } });
      setMe((m) => ({ ...m, onShift: on, shiftSince: on ? new Date().toISOString() : null }));
      load();
      if (on && alerts === "default") {
        const r = await enableAlerts();
        setAlerts(alertsState());
        setNotice({ kind: "ok", text: t(r === "push" ? "You're on shift. Alerts will reach you even with this site closed." : "You're on shift. Keep this tab open to hear new tickets.") });
      } else {
        setNotice({ kind: "ok", text: t(on ? "You're on shift. New tickets will chime." : "You're off shift. Thank you.") });
      }
    } catch (e) {
      setNotice({ kind: "err", text: e.message });
    }
  }

  async function turnOnAlerts() {
    const r = await enableAlerts();
    setAlerts(alertsState());
    setNotice({
      kind: r === "push" || r === "tab" ? "ok" : "err",
      text: t(
        r === "push" ? "Alerts are on, even when this site is closed (while you're on shift)."
        : r === "tab" ? "Alerts are on while this site is open in a tab."
        : r === "denied" ? "Your browser blocked notifications. Allow them for this site in the browser settings."
        : "This browser can't show notifications. New tickets will still chime while the tab is open."),
    });
  }

  const afterHardOne = (t) => t.origin === "student" || t.riskLevel === "RED";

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
      setNotice({ kind: "ok", text: translate(t.riskLevel === "RED" ? "Ticket taken. The Emovra team has also been alerted, as it always is for RED." : "Ticket taken. The clock has started.") });
    } catch (e) {
      if (e.data?.needsTraining) {
        setTab("training");
        setNotice({ kind: "info", text: translate("Finish the training first — then you can take tickets.") });
      } else {
        setNotice({ kind: "err", text: e.status === 409 ? translate("Someone else just took that one.") : e.message });
      }
      load();
    } finally {
      setBusyId(null);
    }
  }

  async function handBack(t) {
    setBusyId(t._id);
    try {
      await api(`/volunteer/tickets/${t._id}/handback`, { method: "POST" });
      setNotice({ kind: "ok", text: translate("Handed back to the queue. That's always okay.") });
      if (chatId === t._id) setChatId(null);
      if (afterHardOne(t)) setCheckin(true);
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
      setNotice({ kind: "ok", text: r.inWindow ? translate("Sent in time. +{n} points.", { n: r.points }) : translate("Sent. It was after the time window, so no points, but it still reached them.") });
      if (chatId === t._id) setChatId(null);
      if (afterHardOne(t)) setCheckin(true);
      load();
      loadMe();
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
      <nav className="nav" aria-label={t("Volunteer sections")}>
        <div className="brand">
          <span aria-hidden="true">🌱</span>
          EMOVRA <small>{t("Volunteers")}</small>
        </div>
        <LangToggle dark />
        <button className={`shift ${me?.onShift ? "on" : ""}`} onClick={toggleShift} aria-pressed={Boolean(me?.onShift)}>
          <span>
            {me?.onShift ? t("On shift") : t("Off shift")}
            <small>{t(queue.onShift === 1 ? "{n} volunteer on shift" : "{n} volunteers on shift", { n: queue.onShift ?? 0 })}</small>
          </span>
          <span className="switch" aria-hidden="true" />
        </button>
        {NAV.map((n) => (
          <button key={n.id} className={tab === n.id && !chatTicket ? "on" : ""} onClick={() => { setTab(n.id); setChatId(null); }}>
            <span aria-hidden="true">{n.icon}</span> {t(n.label)}
            {n.id === "queue" && queue.open.length > 0 && <span className={`count ${queue.redCount ? "red" : ""}`}>{queue.open.length}</span>}
            {n.id === "mine" && active.length > 0 && <span className="count">{active.length}</span>}
            {n.id === "training" && me?.trainingNeeded && <span className="count">!</span>}
            {n.id === "certificate" && me?.certificate?.eligible && <span className="count">✓</span>}
          </button>
        ))}
        <div className="spacer" />
        <div className="me">
          {t("Signed in as")} <b>{firstName || t("volunteer")}</b>{role === "admin" ? ` ${t("(admin)")}` : ""}
          <br />
          <button className="linkish" style={{ color: "#F2B48C", marginTop: 6 }} onClick={onSignOut}>{t("Sign out")}</button>
        </div>
      </nav>

      <main className="main">
        <div className="mobile-lang"><LangToggle /></div>
        <button className={`shift shift-card ${me?.onShift ? "on" : ""}`} onClick={toggleShift} aria-pressed={Boolean(me?.onShift)}>
          <span>
            {me?.onShift ? t("You're on shift") : t("You're off shift")}
            <small>{t(queue.onShift === 1 ? "{n} volunteer on shift" : "{n} volunteers on shift", { n: queue.onShift ?? 0 })} · {t("tap to switch")}</small>
          </span>
          <span className="switch" aria-hidden="true" />
        </button>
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
            onEscalated={() => { setChatId(null); setNotice({ kind: "ok", text: t("Passed to the Emovra team. Thank you for flagging it.") }); setCheckin(true); load(); }}
            Countdown={Countdown}
            Level={Level}
          />
        ) : tab === "queue" ? (
          <>
            <div className="main-head">
              <div>
                <h1>{t("Hi {name}", { name: firstName || t("there") })}</h1>
                <p className="muted" style={{ margin: "6px 0 0" }}>{t("Students waiting for someone. Urgent ones are at the top. This list refreshes by itself.")}</p>
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {alerts !== "granted" && alerts !== "unsupported" && (
                  <button className="btn peach small" onClick={turnOnAlerts}>{t("🔔 Turn on alerts")}</button>
                )}
                <button className="btn ghost small" onClick={load}>{t("Refresh")}</button>
              </div>
            </div>
            {me?.trainingNeeded && (
              <div className="alert info banner">
                <span><b>{t("One step before your first ticket:")}</b> {t("a 10-minute training and quiz.")}</span>
                <button className="btn small" onClick={() => setTab("training")}>{t("Start training")}</button>
              </div>
            )}
            {me && !me.onShift && !me.trainingNeeded && (
              <div className="alert info banner">
                <span>{t("You're off shift, so new tickets won't alert you.")}</span>
                <button className="btn small" onClick={toggleShift}>{t("Go on shift")}</button>
              </div>
            )}
            <div className="stats">
              <div className="stat"><b>{queue.open.length}</b><span className="small muted">{t("waiting")}</span></div>
              <div className={`stat ${queue.redCount ? "red" : ""}`}><b>{queue.redCount}</b><span className="small muted">{t("urgent (RED)")}</span></div>
              <div className="stat"><b>{active.length}</b><span className="small muted">{t("with you now")}</span></div>
            </div>
            {queue.open.length === 0 ? (
              <div className="card empty">
                <img src="/stickers/smiley-star.webp" alt="" />
                <h3 className="serif" style={{ fontSize: 26 }}>{t("No one is waiting")}</h3>
                <p className="muted small">{t("Keep this tab open. New tickets show up here and in the tab title.")}</p>
              </div>
            ) : (
              <div className="tickets">
                {queue.open.map((t) => (
                  <div key={t._id} className={`ticket ${t.riskLevel}`}>
                    <div>
                      <div className="meta">
                        <Level level={t.riskLevel} />
                        <span className="tag plain">{translate(LANG[t.lang] || t.lang)}</span>
                        <span className="small muted">{translate("waiting {t}", { t: ago(t.createdAt) })}</span>
                      </div>
                      <div className="what">{translate(SURFACE[t.surface] || "Flagged by the app")}</div>
                      <div className="small muted">
                        {translate(t.origin === "student" ? "They pressed “Talk to a volunteer”. You'll chat with them." : "You'll send one ready-made resource. You won't see what they wrote.")}
                        {t.riskLevel === "RED" && translate(" You have 5 minutes once you take it.")}
                      </div>
                    </div>
                    <div className="actions">
                      <button className={`btn ${t.riskLevel === "RED" ? "red" : ""}`} disabled={busyId === t._id} onClick={() => accept(t)}>
                        {busyId === t._id ? translate("Taking…") : translate("Take this")}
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
                <h1>{t("My tickets")}</h1>
                <p className="muted" style={{ margin: "6px 0 0" }}>{t("Tickets you took. Finish each one by sending a resource, or hand it back.")}</p>
              </div>
            </div>
            {active.length === 0 && (
              <div className="card empty">
                <img src="/stickers/white-hibiscus.webp" alt="" />
                <h3 className="serif" style={{ fontSize: 26 }}>{t("Nothing with you right now")}</h3>
                <button className="btn small" onClick={() => setTab("queue")}>{t("Go to the queue")}</button>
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
                <h3 style={{ margin: "28px 0 10px" }}>{t("Finished")}</h3>
                <div className="tickets">
                  {done.map((t) => (
                    <div key={t._id} className={`ticket ${t.riskLevel}`} style={{ opacity: 0.75 }}>
                      <div className="meta">
                        <Level level={t.riskLevel} />
                        <span className="small">{translate(SURFACE[t.surface] || "")}</span>
                        <span className="tag green">{translate("Sent:")} {templates.find((x) => x.key === t.templateKey)?.label || t.templateKey}</span>
                      </div>
                      <span className="small muted">{ago(t.acceptedAt)}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </>
        ) : tab === "training" ? (
          <Training passedAt={me?.trainingPassedAt} onPassed={() => loadMe()} />
        ) : tab === "points" ? (
          <Points me={me} />
        ) : tab === "certificate" ? (
          <Certificate me={me} />
        ) : (
          <Guide />
        )}
        {checkin && (
          <CheckinModal
            onDone={(f) => {
              setCheckin(false);
              if (f === "break") setMe((m) => ({ ...m, onShift: false }));
            }}
          />
        )}
      </main>
    </div>
  );
}

function MyTicket({ t, templates, busy, onChat, onHandBack, onSend }) {
  const [pick, setPick] = useState("");
  const { t: tr } = useLang();
  const usable = templates.filter((x) => !x.lang || x.lang.includes(t.lang));
  return (
    <div className={`ticket ${t.riskLevel}`} style={{ alignItems: "flex-start" }}>
      <div style={{ flex: "1 1 260px" }}>
        <div className="meta">
          <Level level={t.riskLevel} />
          <span className="tag plain">{tr(LANG[t.lang] || t.lang)}</span>
          <Countdown dueAt={t.dueAt} />
        </div>
        <div className="what">{tr(SURFACE[t.surface] || "Flagged by the app")}</div>
        {t.origin === "student" && (
          <button className="btn small" style={{ marginTop: 10 }} onClick={onChat}>{tr("Open chat")}</button>
        )}
      </div>
      <div style={{ flex: "1 1 280px", display: "grid", gap: 8 }}>
        <label className="small" htmlFor={`tpl-${t._id}`} style={{ fontWeight: 600 }}>{tr("Finish by sending a resource")}</label>
        <div style={{ display: "flex", gap: 8 }}>
          <select id={`tpl-${t._id}`} className="select" value={pick} onChange={(e) => setPick(e.target.value)}>
            <option value="">{tr("Choose a resource…")}</option>
            {usable.map((x) => <option key={x.key} value={x.key}>{x.label}</option>)}
          </select>
          <button className="btn" disabled={!pick || busy} onClick={() => onSend(pick)}>{tr("Send")}</button>
        </div>
        <button className="linkish small" style={{ justifySelf: "start" }} disabled={busy} onClick={onHandBack}>{tr("Hand back to the queue")}</button>
      </div>
    </div>
  );
}

function Guide() {
  const { t } = useLang();
  return (
    <>
      <div className="main-head"><h1>{t("How to help")}</h1></div>
      <div className="card">
        <ol className="rules">
          <li><b>{t("Listen first.")}</b> {t("Let them say it in their own words. Short replies, no lectures.")}</li>
          <li><b>{t("Never ask who they are.")}</b> {t("No names, school, class, phone numbers, Instagram or meeting up. The chat blocks contact details and plans to meet, and blocked attempts are logged.")}</li>
          <li><b>{t("Don't promise secrecy.")}</b> {t("If someone is in danger, the Emovra team has to know.")}</li>
          <li><b>{t("Danger right now?")}</b> {t("Share Tele-MANAS")} <b>14416</b> {t("or Kiran")} <b>1800-599-0019</b>{t(", then press")} <b>{t("“Pass to the team”")}</b> {t("in the chat.")}</li>
          <li><b>{t("RED tickets")}</b> {t("are urgent: you have 5 minutes. The Emovra team is always alerted too, so you're never handling it alone.")}</li>
          <li><b>{t("Not okay to continue?")}</b> {t("Hand the ticket back. It's never counted against you.")}</li>
          <li><b>{t("Look after yourself.")}</b> {t("If something you read stays with you, talk to the volunteer coordinator.")}</li>
        </ol>
      </div>
    </>
  );
}
