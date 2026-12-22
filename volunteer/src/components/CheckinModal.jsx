import { useState } from "react";
import { api } from "../api.js";

/** Asked after a chat or an urgent ticket: how is the volunteer doing? */
export default function CheckinModal({ onDone }) {
  const [feeling, setFeeling] = useState(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(null);
  const [err, setErr] = useState("");

  async function send() {
    setBusy(true);
    setErr("");
    try {
      await api("/volunteer/checkin", { method: "POST", body: { feeling, note } });
      setSent(feeling);
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }

  const choices = [
    { id: "ok", label: "I'm okay", hint: "Carry on" },
    { id: "break", label: "I need a break", hint: "Takes you off shift" },
    { id: "talk", label: "I'd like to talk to someone", hint: "The team will reach out" },
  ];

  return (
    <div className="modal-back">
      <div className="modal" role="dialog" aria-labelledby="ck-title">
        {sent ? (
          <>
            <h3 id="ck-title" className="serif" style={{ fontSize: 26 }}>
              {sent === "talk" ? "Someone will reach out" : sent === "break" ? "Take your time" : "Thank you"}
            </h3>
            <p className="small muted">
              {sent === "talk"
                ? "The Emovra team has been told. You did the right thing asking."
                : sent === "break"
                ? "You're off shift now. Come back whenever you're ready."
                : "Thanks for helping. Look after yourself too."}
            </p>
            <button className="btn block" onClick={() => onDone(sent)}>Close</button>
          </>
        ) : (
          <>
            <h3 id="ck-title" className="serif" style={{ fontSize: 26 }}>How are you after that?</h3>
            <p className="small muted" style={{ marginTop: 4 }}>Hard conversations can stay with you. Be honest — this only goes to the Emovra team.</p>
            <div style={{ display: "grid", gap: 8, margin: "14px 0" }}>
              {choices.map((c) => (
                <button key={c.id} type="button" className={`choice ${feeling === c.id ? "on" : ""}`} onClick={() => setFeeling(c.id)}>
                  <b>{c.label}</b>
                  <span className="small muted">{c.hint}</span>
                </button>
              ))}
            </div>
            {feeling === "talk" && (
              <textarea className="textarea" maxLength={500} placeholder="Anything you want them to know? (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
            )}
            {err && <div className="alert err" style={{ marginTop: 10 }}>{err}</div>}
            <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 12 }}>
              <button className="btn ghost" onClick={() => onDone(null)}>Skip</button>
              <button className="btn" disabled={!feeling || busy} onClick={send}>{busy ? "Sending…" : "Send"}</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
