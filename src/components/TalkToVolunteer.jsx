/**
 * "Talk to a volunteer" for the MAIN Emovra app.
 *
 * Drop in src/components/TalkToVolunteer.jsx and render it anywhere a student
 * should be able to ask for someone. It handles all three states by itself:
 *
 *   nothing yet   ->  the button
 *   waiting       ->  "waiting for a volunteer", with a cancel
 *   connected     ->  the chat
 *
 *   import TalkToVolunteer from "../components/TalkToVolunteer";
 *   <TalkToVolunteer lang="en" />
 */

import { useEffect, useState, useCallback } from 'react';
import StudentChat from './StudentChat';
import { useLanguage } from '../i18n/LanguageContext.jsx';
import { callSupport as call, markChatSeen } from '../utils/supportApi.js';


export default function TalkToVolunteer({ lang: langProp }) {
  const { t, lang: appLang } = useLanguage();
  const lang = langProp || appLang || 'en';
  const [ticket, setTicket] = useState(null);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const refresh = useCallback(async () => {
    try {
      const r = await call('/mine');
      setTicket(r.ticket);
      setResult(r.result || null);
      markChatSeen(r.ticket?.latest); // the panel is open, so it's on screen
      setErr('');
    } catch (e) {
      setErr(e.message);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // Check every five seconds: while waiting, to see if someone picked it up;
  // while chatting, in case the volunteer had to hand over or it ended.
  const live = Boolean(ticket);
  useEffect(() => {
    if (!live) return;
    const poll = setInterval(refresh, 5000);
    return () => clearInterval(poll);
  }, [live, refresh]);

  async function done() {
    const id = result._id;
    setResult(null);
    try {
      await call(`/${id}/seen`, { method: 'POST' });
    } catch {
      // It will simply show once more next time.
    }
  }

  async function request() {
    setBusy(true);
    setErr('');
    try {
      const r = await call('/request', {
        method: 'POST',
        body: JSON.stringify({ lang }),
      });
      setTicket(r.ticket);
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function cancel() {
    try {
      await call(`/${ticket._id}/cancel`, { method: 'POST' });
      setTicket(null);
    } catch (e) {
      setErr(e.message);
      refresh();
    }
  }

  // ---- connected, or just ended: the chat. Same place in the tree for both,
  // so the last message and the rating appear without a flicker.
  const chatId = ticket?.connected ? ticket._id : !ticket && result?.kind === 'chat' ? result._id : null;
  if (chatId) {
    return (
      <div className="ttv">
        <StudentChat key={chatId} ticketId={chatId} />
        {!ticket && <button className="ttv-btn" onClick={done}>{t('ttv.done')}</button>}
      </div>
    );
  }

  // ---- something a volunteer sent, or nobody was free
  if (!ticket && result) {
    return (
      <div className="ttv">
        <h3>{t(result.kind === 'missed' ? 'ttv.missedTitle' : 'ttv.resourceTitle')}</h3>
        <p style={{ whiteSpace: 'pre-line', fontSize: 14, color: 'var(--text)' }}>{result.kind === 'missed' ? t('ttv.missedBody') : result.text}</p>
        <button className="ttv-btn" onClick={done}>{t('ttv.done')}</button>
      </div>
    );
  }

  // ---- two minutes and nobody has joined. Still in the queue.
  if (ticket?.waiting && ticket.slow) {
    return (
      <div className="ttv ttv-waiting">
        <h3>{t('ttv.noneTitle')}</h3>
        <p style={{ fontSize: 14, color: 'var(--text)' }}>{t('ttv.noneBody')}</p>
        <a className="ttv-btn" href="tel:14416" style={{ display: 'inline-block', textDecoration: 'none' }}>{t('ttv.noneCall')}</a>
        <p className="ttv-small">{t('ttv.stillWaiting')}</p>
        <button className="ttv-ghost" onClick={cancel}>{t('ttv.stopWaiting')}</button>
        {err && <p className="ttv-err">{err}</p>}
      </div>
    );
  }

  // ---- waiting
  if (ticket?.waiting) {
    return (
      <div className="ttv ttv-waiting">
        <div className="ttv-dot" />
        <h3>{t('ttv.waitingTitle')}</h3>
        <p>
          {ticket.ahead > 0
            ? (ticket.ahead === 1 ? t('ttv.aheadOne') : t('ttv.aheadMany', { n: ticket.ahead }))
            : t('ttv.youAreNext')}
        </p>
        <p className="ttv-small">
          {t('ttv.notInstant')}
        </p>
        <button className="ttv-ghost" onClick={cancel}>
          {t('ttv.cancel')}
        </button>
        {err && <p className="ttv-err">{err}</p>}
      </div>
    );
  }

  // ---- nothing yet
  return (
    <div className="ttv">
      <h3>{t('ttv.title')}</h3>
      <p>{t('ttv.desc')}</p>
      <button className="ttv-btn" onClick={request} disabled={busy}>
        {busy ? t('ttv.asking') : t('ttv.button')}
      </button>
      {err && <p className="ttv-err">{err}</p>}
    </div>
  );
}
