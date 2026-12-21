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
import PocsoNotice from './PocsoNotice.jsx';

const API = import.meta.env.VITE_API_URL || '';

async function call(path, options = {}) {
  const res = await fetch(`${API}/api/support${path}`, {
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

export default function TalkToVolunteer({ lang: langProp }) {
  const { t, lang: appLang } = useLanguage();
  const lang = langProp || appLang || 'en';
  const [ticket, setTicket] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const refresh = useCallback(async () => {
    try {
      const r = await call('/mine');
      setTicket(r.ticket);
    } catch (e) {
      setErr(e.message);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // While waiting, check every five seconds to see if someone picked it up.
  useEffect(() => {
    if (!ticket?.waiting) return;
    const poll = setInterval(refresh, 5000);
    return () => clearInterval(poll);
  }, [ticket?.waiting, refresh]);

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

  // ---- connected: hand over to the chat
  if (ticket?.connected) {
    return <StudentChat ticketId={ticket._id} />;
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
      <PocsoNotice />
      <button className="ttv-btn" onClick={request} disabled={busy}>
        {busy ? t('ttv.asking') : t('ttv.button')}
      </button>
      {err && <p className="ttv-err">{err}</p>}
    </div>
  );
}
