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

const API = import.meta.env.VITE_API_URL || '';

const clock = (iso) =>
  new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

async function call(path, options = {}) {
  const res = await fetch(`${API}/api/messages${path}`, {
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

export default function StudentChat({ ticketId, onClose }) {
  const { t } = useLanguage();
  const [messages, setMessages] = useState([]);
  const [who, setWho] = useState('');
  const [closed, setClosed] = useState(false);
  const [draft, setDraft] = useState('');
  const [err, setErr] = useState('');
  const [rated, setRated] = useState(null);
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
      <header>
        <strong>{who || t('sc.aVolunteer')}</strong>
        <span>{t('sc.trained')}</span>
        {onClose && (
          <button onClick={onClose} aria-label={t('sc.close')}>
            ×
          </button>
        )}
      </header>

      <p className="sc-note">{t('sc.notCounsellor', { who: who || t('sc.aVolunteer') })}</p>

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
