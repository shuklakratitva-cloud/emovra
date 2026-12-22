import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../api.js";
import { LANG } from "../labels.js";
import { useLang } from "../i18n.jsx";

/**
 * Ready lines in the student's language, so a nervous new volunteer can
 * start well. Tapping one puts it in the box to edit; nothing sends by itself.
 */
const LINES = {
  en: {
    start: [
      "Hi, I'm glad you reached out. What's on your mind?",
      "Hi, I'm here and I'm listening. Take your time.",
      "Hello! Thank you for asking to talk. How are you feeling right now?",
    ],
    kind: [
      "That sounds really hard.",
      "It makes sense that you feel that way.",
      "Thank you for telling me. That took courage.",
      "What's weighing on you the most right now?",
      "You don't have to figure it all out today.",
    ],
  },
  hi: {
    start: [
      "नमस्ते, अच्छा लगा कि आपने बात की। आपके मन में क्या चल रहा है?",
      "नमस्ते, मैं यहाँ हूँ और सुन रहा/रही हूँ। आराम से बताइए।",
      "हाय! बात करने के लिए धन्यवाद। अभी आप कैसा महसूस कर रहे हैं?",
    ],
    kind: [
      "यह सच में बहुत मुश्किल लगता है।",
      "आपका ऐसा महसूस करना बिल्कुल समझ में आता है।",
      "बताने के लिए धन्यवाद। इसके लिए हिम्मत चाहिए।",
      "अभी सबसे ज़्यादा क्या परेशान कर रहा है?",
      "आपको आज ही सब कुछ हल करने की ज़रूरत नहीं है।",
    ],
  },
  hinglish: {
    start: [
      "Hi, accha laga ki aapne reach out kiya. Mann mein kya chal raha hai?",
      "Hi, main yahan hoon aur sun raha/rahi hoon. Aaram se batao.",
      "Hello! Baat karne ke liye thank you. Abhi kaisa feel ho raha hai?",
    ],
    kind: [
      "Yeh sach mein bahut tough lag raha hai.",
      "Aisa feel karna bilkul samajh aata hai.",
      "Batane ke liye thank you. Isme himmat lagti hai.",
      "Abhi sabse zyada kya pareshaan kar raha hai?",
      "Sab kuch aaj hi solve karna zaroori nahi hai.",
    ],
  },
};

function time(d) {
  return new Date(d).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export default function Chat({ ticket, templates, busy, onBack, onHandBack, onSend, onEscalated, Countdown, Level }) {
  const [data, setData] = useState(null);
  const [text, setText] = useState("");
  const [err, setErr] = useState("");
  const [sending, setSending] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [escalating, setEscalating] = useState(false);
  const [reason, setReason] = useState("");
  const [pick, setPick] = useState("");
  const bodyRef = useRef(null);
  const lastCount = useRef(0);
  const inputRef = useRef(null);
  const { t } = useLang();

  const load = useCallback(async () => {
    try {
      setData(await api(`/messages/${ticket._id}`));
    } catch (e) {
      setErr(e.message);
    }
  }, [ticket._id]);

  useEffect(() => {
    load();
    const id = setInterval(load, 4000);
    return () => clearInterval(id);
  }, [load]);

  // Scroll to the newest message when one arrives.
  useEffect(() => {
    const n = data?.messages?.length || 0;
    if (n !== lastCount.current && bodyRef.current) {
      bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
      lastCount.current = n;
    }
  }, [data]);

  async function submit(e) {
    e?.preventDefault();
    const t = text.trim();
    if (!t) return;
    setSending(true);
    setErr("");
    try {
      const msg = await api(`/messages/${ticket._id}`, { method: "POST", body: { text: t } });
      setText("");
      setData((d) => ({ ...d, messages: [...(d?.messages || []), msg] }));
    } catch (e2) {
      // 422 = the safety filter stopped it (contact details, meeting up, secrecy...)
      setErr(e2.status === 422 ? t("Not sent: {msg}", { msg: e2.message }) : e2.message);
    } finally {
      setSending(false);
    }
  }

  async function escalate() {
    setSending(true);
    try {
      await api(`/messages/${ticket._id}/escalate`, { method: "POST", body: { reason } });
      onEscalated();
    } catch (e) {
      setErr(e.message);
      setSending(false);
    }
  }

  const closed = data?.closed || (data && data.status !== "ACCEPTED");
  const usable = templates.filter((x) => !x.lang || x.lang.includes(ticket.lang));

  return (
    <div className="chat">
      <div className="chat-head">
        <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          <button className="btn ghost small" onClick={onBack} aria-label={t("Back to my tickets")}>←</button>
          <b>{t("A student")}</b>
          <Level level={ticket.riskLevel} />
          <span className="tag plain">{t(LANG[ticket.lang] || ticket.lang)}</span>
          <Countdown dueAt={ticket.dueAt} />
        </div>
        {!closed && (
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button className="btn small peach" onClick={() => setFinishing(true)}>{t("Finish")}</button>
            <button className="btn small red" onClick={() => setEscalating(true)}>{t("Pass to the team")}</button>
            <button className="btn small ghost" disabled={busy} onClick={onHandBack}>{t("Hand back")}</button>
          </div>
        )}
      </div>

      <div style={{ display: "flex", flexDirection: "column", minHeight: 0 }}>
        {data?.flagged && (
          <div className="flag">{t("⚠ They used crisis words. Share Tele-MANAS 14416 / Kiran 1800-599-0019 and press “Pass to the team”.")}</div>
        )}
        <div className="chat-body" ref={bodyRef} style={{ flex: 1 }}>
          {!data && <p className="muted small">{t("Loading conversation…")}</p>}
          {data && data.messages.length === 0 && (
            <div className="bubble system">{t("They asked to talk. Say hello — keep it simple and warm.")}</div>
          )}
          {data?.messages.map((m) => (
            <div key={m._id} className={`bubble ${m.from === "system" ? "system" : m.mine ? "me" : "them"}`}>
              {m.text}
              <time>{time(m.createdAt)}</time>
            </div>
          ))}
        </div>
      </div>

      {closed ? (
        <div className="chat-foot"><span className="muted small">{t("This conversation is closed.")}</span></div>
      ) : (
        <form className="chat-foot" onSubmit={submit}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <Starters
              lines={LINES[ticket.lang] || LINES.en}
              first={!data?.messages?.some((m) => m.from === "volunteer")}
              onPick={(line) => { setText(line); setTimeout(() => inputRef.current?.focus(), 0); }}
            />
            {err && <div className="small" style={{ color: "var(--red)", marginBottom: 6 }}>{err}</div>}
            <textarea
              ref={inputRef}
              className="textarea"
              placeholder={t("Write a message…")}
              value={text}
              maxLength={2000}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(); } }}
            />
          </div>
          <button className="btn" disabled={sending || !text.trim()}>{t("Send")}</button>
        </form>
      )}

      {finishing && (
        <div className="modal-back" onClick={() => setFinishing(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3 className="serif" style={{ fontSize: 26 }}>{t("Finish the chat")}</h3>
            <p className="small muted">{t("Send one resource to close the conversation. Say goodbye in the chat first.")}</p>
            <select className="select" value={pick} onChange={(e) => setPick(e.target.value)}>
              <option value="">{t("Choose a resource…")}</option>
              {usable.map((x) => <option key={x.key} value={x.key}>{x.label}</option>)}
            </select>
            <div style={{ display: "flex", gap: 8, marginTop: 14, justifyContent: "flex-end" }}>
              <button className="btn ghost" onClick={() => setFinishing(false)}>{t("Cancel")}</button>
              <button className="btn" disabled={!pick || busy} onClick={() => onSend(pick)}>{t("Send and finish")}</button>
            </div>
          </div>
        </div>
      )}

      {escalating && (
        <div className="modal-back" onClick={() => setEscalating(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3 className="serif" style={{ fontSize: 26 }}>{t("Pass to the Emovra team")}</h3>
            <p className="small muted">{t("Use this if they may be in danger, or it's more than you can handle. The chat closes and the team is alerted.")}</p>
            <textarea className="textarea" maxLength={300} placeholder={t("Why? (optional, a few words)")} value={reason} onChange={(e) => setReason(e.target.value)} />
            <div style={{ display: "flex", gap: 8, marginTop: 14, justifyContent: "flex-end" }}>
              <button className="btn ghost" onClick={() => setEscalating(false)}>{t("Cancel")}</button>
              <button className="btn red" disabled={sending} onClick={escalate}>{t("Pass it on")}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/** Opening lines before the first message, kind replies after. Collapsible. */
function Starters({ lines, first, onPick }) {
  const { t } = useLang();
  const [open, setOpen] = useState(true);
  const list = first ? lines.start : lines.kind;
  return (
    <div className="starters">
      <button type="button" className="starters-head" onClick={() => setOpen(!open)} aria-expanded={open}>
        💡 {first ? t("Ways to start") : t("Kind things to say")} <span aria-hidden="true">{open ? "▾" : "▸"}</span>
      </button>
      {open && (
        <>
          <div className="starters-list">
            {list.map((l) => (
              <button type="button" key={l} className="starter" onClick={() => onPick(l)}>{l}</button>
            ))}
          </div>
          {first && <div className="small muted" style={{ marginBottom: 6 }}>{t("Tap one to put it in the box. Change it to sound like you.")}</div>}
        </>
      )}
    </div>
  );
}
