import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../api.js";
import { LANG } from "../labels.js";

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
      setErr(e2.status === 422 ? `Not sent: ${e2.message}` : e2.message);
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
          <button className="btn ghost small" onClick={onBack} aria-label="Back to my tickets">←</button>
          <b>A student</b>
          <Level level={ticket.riskLevel} />
          <span className="tag plain">{LANG[ticket.lang] || ticket.lang}</span>
          <Countdown dueAt={ticket.dueAt} />
        </div>
        {!closed && (
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button className="btn small peach" onClick={() => setFinishing(true)}>Finish</button>
            <button className="btn small red" onClick={() => setEscalating(true)}>Pass to the team</button>
            <button className="btn small ghost" disabled={busy} onClick={onHandBack}>Hand back</button>
          </div>
        )}
      </div>

      <div style={{ display: "flex", flexDirection: "column", minHeight: 0 }}>
        {data?.flagged && (
          <div className="flag">⚠ They used crisis words. Share Tele-MANAS 14416 / Kiran 1800-599-0019 and press “Pass to the team”.</div>
        )}
        <div className="chat-body" ref={bodyRef} style={{ flex: 1 }}>
          {!data && <p className="muted small">Loading conversation…</p>}
          {data && data.messages.length === 0 && (
            <div className="bubble system">They asked to talk. Say hello — keep it simple and warm.</div>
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
        <div className="chat-foot"><span className="muted small">This conversation is closed.</span></div>
      ) : (
        <form className="chat-foot" onSubmit={submit}>
          <div style={{ flex: 1 }}>
            {err && <div className="small" style={{ color: "var(--red)", marginBottom: 6 }}>{err}</div>}
            <textarea
              className="textarea"
              placeholder="Write a message…"
              value={text}
              maxLength={2000}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(); } }}
            />
          </div>
          <button className="btn" disabled={sending || !text.trim()}>Send</button>
        </form>
      )}

      {finishing && (
        <div className="modal-back" onClick={() => setFinishing(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3 className="serif" style={{ fontSize: 26 }}>Finish the chat</h3>
            <p className="small muted">Send one resource to close the conversation. Say goodbye in the chat first.</p>
            <select className="select" value={pick} onChange={(e) => setPick(e.target.value)}>
              <option value="">Choose a resource…</option>
              {usable.map((x) => <option key={x.key} value={x.key}>{x.label}</option>)}
            </select>
            <div style={{ display: "flex", gap: 8, marginTop: 14, justifyContent: "flex-end" }}>
              <button className="btn ghost" onClick={() => setFinishing(false)}>Cancel</button>
              <button className="btn" disabled={!pick || busy} onClick={() => onSend(pick)}>Send and finish</button>
            </div>
          </div>
        </div>
      )}

      {escalating && (
        <div className="modal-back" onClick={() => setEscalating(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3 className="serif" style={{ fontSize: 26 }}>Pass to the Emovra team</h3>
            <p className="small muted">Use this if they may be in danger, or it's more than you can handle. The chat closes and the team is alerted.</p>
            <textarea className="textarea" maxLength={300} placeholder="Why? (optional, a few words)" value={reason} onChange={(e) => setReason(e.target.value)} />
            <div style={{ display: "flex", gap: 8, marginTop: 14, justifyContent: "flex-end" }}>
              <button className="btn ghost" onClick={() => setEscalating(false)}>Cancel</button>
              <button className="btn red" disabled={sending} onClick={escalate}>Pass it on</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
