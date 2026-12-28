/**
 * Student side of the conversation, for the MAIN Emovra app.
 *
 * Drop this in src/components/StudentChat.jsx and render it wherever the
 * student should see that someone has replied. It needs one prop, the
 * ticketId, and it reads the token from localStorage the way the rest of
 * your app does.
 *
 *   <StudentChat ticketId={ticketId} onClose={() => setOpen(false)} />
 */

import { useEffect, useRef, useState, useCallback } from 'react';
import { useLanguage } from '../i18n/LanguageContext.jsx';
import { API_BASE } from '../config/api.js';


const clock = (iso) =>
  new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

async function call(path, options = {}) {
  const res = await fetch(`${API_BASE}/messages${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${localStorage.getItem('token')}`,
      ...(options.headers || {}),
    },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.msg || body.error || 'Something went wrong');
  return body;
}

// The chat had no styles anywhere, so it rendered as plain stacked text.
const SC_CSS = `
.sc { display: flex; flex-direction: column; gap: 8px; color: #2F3A2C; font-size: 14px; max-height: 70vh; }
.sc > header { display: flex; align-items: baseline; gap: 8px; padding-right: 28px; }
.sc > header strong { font-size: 16px; color: #3A5230; }
.sc > header span { font-size: 12px; color: #5B6656; }
.sc > header button { margin-left: auto; background: none; border: 0; font-size: 20px; cursor: pointer; color: #2F3A2C; }
.sc-note { margin: 0; font-size: 12px; color: #5B6656; background: #F1EFD9; border-radius: 10px; padding: 8px 10px; line-height: 1.5; }
.sc-log { flex: 1; min-height: 160px; overflow-y: auto; display: flex; flex-direction: column; gap: 6px; padding: 4px 2px; }
.sc-bubble { max-width: 82%; border-radius: 14px; padding: 8px 12px; line-height: 1.45; }
.sc-bubble p { margin: 0; white-space: pre-line; overflow-wrap: anywhere; }
.sc-bubble time { display: block; font-size: 10px; opacity: .6; margin-top: 2px; text-align: right; }
.sc-theirs { align-self: flex-start; background: #FFFDF6; border: 1px solid #CCCEB0; border-bottom-left-radius: 4px; }
.sc-mine { align-self: flex-end; background: #DDE6D3; border-bottom-right-radius: 4px; }
.sc-system { align-self: center; background: none; font-style: italic; font-size: 12px; color: #5B6656; text-align: center; margin: 0; }
.sc-err { margin: 0; color: #B42318; font-size: 13px; }
.sc-closed { text-align: center; font-size: 13px; color: #5B6656; }
.sc-closed p { margin: 4px 0; }
.sc-box { display: flex; gap: 8px; align-items: flex-end; }
.sc-box textarea { flex: 1; resize: none; border: 1px solid #CCCEB0; border-radius: 12px; padding: 8px 10px; font: inherit; background: #FFFDF6; color: #2F3A2C; }
.sc-box button { background: #3A5230; color: #FFFDF6; border: 0; border-radius: 999px; padding: 9px 16px; font-weight: 700; cursor: pointer; }
.sc-box button:disabled { opacity: .5; cursor: not-allowed; }
`;

export default function StudentChat({ ticketId, onClose }) {
  const { t } = useLanguage();
  const [messages, setMessages] = useState([]);
  const [who, setWho] = useState('');
  const [closed, setClosed] = useState(false);
  const [draft, setDraft] = useState('');
  const [err, setErr] = useState('');
  const [rated, setRated] = useState(null);
  const [reporting, setReporting] = useState(false);
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const [reported, setReported] = useState(false);
  const endRef = useRef(null);

  const load = useCallback(async () => {
    try {
      const r = await call(`/${ticketId}`);
      setMessages(r.messages);
      setWho(r.volunteerName || '');
      setClosed(r.closed);
      if (r.rated) setRated(r.rated);
      setErr('');
    } catch (e) {
      setErr(e.message);
    }
  }, [ticketId]);

  useEffect(() => {
    load();
    const poll = setInterval(load, 3000);
    return () => clearInterval(poll);
  }, [load]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  async function report() {
    try {
      await call(`/${ticketId}/report`, { method: 'POST', body: JSON.stringify({ reason, note }) });
      setReported(true);
      setReporting(false);
    } catch (e) {
      setErr(e.message);
    }
  }

  async function rate(value) {
    setRated(value);
    try {
      await call(`/${ticketId}/rate`, { method: 'POST', body: JSON.stringify({ value }) });
    } catch {
      // Already rated, or the network blinked. Either way, nothing to fix.
    }
  }

  async function send(e) {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    try {
      const m = await call(`/${ticketId}`, {
        method: 'POST',
        body: JSON.stringify({ text }),
      });
      setMessages((prev) => [...prev, m]);
      setDraft('');
    } catch (e2) {
      setErr(e2.message);
    }
  }

  return (
    <div className="sc">
      <style>{SC_CSS}</style>
      <header>
        <strong>{who || t('sc.aVolunteer')}</strong>
        <span>{t('sc.trained')}</span>
        {onClose && (
          <button onClick={onClose} aria-label={t('sc.close')}>
            ×
          </button>
        )}
      </header>

      <p className="sc-note">
        {t('sc.notCounsellor', { who: who || t('sc.aVolunteer') })}{' '}
        {reported ? (
          <span style={{ fontWeight: 600 }}>{t('sc.reportThanks')}</span>
        ) : (
          <button type="button" onClick={() => setReporting(!reporting)} style={{ background: 'none', border: 0, padding: 0, color: 'inherit', textDecoration: 'underline', cursor: 'pointer', fontSize: 'inherit' }}>
            {t('sc.report')}
          </button>
        )}
      </p>
      {reporting && !reported && (
        <div className="sc-report" style={{ border: '1px solid var(--border, #CCCEB0)', borderRadius: 12, padding: 12, margin: '6px 0', background: 'var(--card-bg, #FFFDF6)' }}>
          <p style={{ margin: '0 0 8px', fontWeight: 600 }}>{t('sc.reportTitle')}</p>
          <div style={{ display: 'grid', gap: 6 }}>
            {['personal', 'uncomfortable', 'rude', 'other'].map((r) => (
              <label key={r} style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 14 }}>
                <input type="radio" name="sc-report" checked={reason === r} onChange={() => setReason(r)} />
                {t('sc.reason.' + r)}
              </label>
            ))}
          </div>
          <textarea rows={2} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} placeholder={t('sc.reportNote')} style={{ width: '100%', marginTop: 8, borderRadius: 8, padding: 8, border: '1px solid var(--border, #CCCEB0)', fontFamily: 'inherit' }} />
          <p style={{ fontSize: 12, opacity: 0.75, margin: '6px 0' }}>{t('sc.reportPrivate')}</p>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" disabled={!reason} onClick={report} style={{ background: '#B42318', color: '#fff', border: 0, borderRadius: 999, padding: '6px 14px', fontWeight: 700, cursor: reason ? 'pointer' : 'not-allowed', opacity: reason ? 1 : 0.6 }}>{t('sc.reportSend')}</button>
            <button type="button" onClick={() => setReporting(false)} style={{ background: 'transparent', border: '1px solid var(--border, #CCCEB0)', borderRadius: 999, padding: '6px 14px', cursor: 'pointer', color: 'inherit' }}>{t('sc.close')}</button>
          </div>
        </div>
      )}

      <div className="sc-log">
        {messages.map((m) =>
          m.from === 'system' ? (
            <p key={m._id} className="sc-bubble sc-system">
              {m.text}
            </p>
          ) : (
            <div
              key={m._id}
              className={`sc-bubble ${m.mine ? 'sc-mine' : 'sc-theirs'}`}
            >
              <p>{m.text}</p>
              <time>{clock(m.createdAt)}</time>
            </div>
          )
        )}
        <div ref={endRef} />
      </div>

      {err && <p className="sc-err">{err}</p>}

      {closed ? (
        <div className="sc-closed">
          <p>{t('sc.ended')}</p>
          {rated ? (
            <p style={{ fontWeight: 600 }}>{t('sc.rateThanks')}</p>
          ) : (
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap' }}>
              <span>{t('sc.rateQ')}</span>
              <button type="button" onClick={() => rate('up')} aria-label={t('sc.rateUp')} style={{ fontSize: 20, background: 'transparent', border: '1px solid var(--border, #CCCEB0)', borderRadius: 999, padding: '4px 12px', cursor: 'pointer' }}>👍</button>
              <button type="button" onClick={() => rate('down')} aria-label={t('sc.rateDown')} style={{ fontSize: 20, background: 'transparent', border: '1px solid var(--border, #CCCEB0)', borderRadius: 999, padding: '4px 12px', cursor: 'pointer' }}>👎</button>
            </div>
          )}
        </div>
      ) : (
        <form className="sc-box" onSubmit={send}>
          <textarea
            rows={2}
            value={draft}
            maxLength={2000}
            placeholder={t('sc.placeholder')}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) send(e);
            }}
          />
          <button disabled={!draft.trim()}>{t('sc.send')}</button>
        </form>
      )}
    </div>
  );
}
