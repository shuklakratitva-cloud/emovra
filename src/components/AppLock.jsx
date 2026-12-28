import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useLocation } from "react-router-dom";
import { useLanguage } from "../i18n/LanguageContext.jsx";
import { API_BASE as API } from "../config/api.js";
import { clearAppStorage } from "../utils/storage.js";
import { LOCK_CHANGED, checkPin, forgetSeen, getLock, markSeen, removeLock, shouldLock, waitMs } from "../utils/appLock.js";
import PinPad from "./PinPad.jsx";
import "./AppLock.css";

const PRIVATE = /^\/(app|dashboard|admin)(\/|$)/i;

// Wraps the routes. The landing page and legal pages stay open.
// - Opening Emovra locked: the private page is not rendered at all.
// - Locking after it was open: the page stays mounted underneath, hidden and
//   inert, so a half-written journal entry is still there after the PIN.
export default function AppLock({ children }) {
  const { pathname } = useLocation();
  const [locked, setLocked] = useState(shouldLock);
  const [opened, setOpened] = useState(() => !shouldLock());
  const show = locked && PRIVATE.test(pathname);

  useEffect(() => {
    const lockNow = () => { forgetSeen(); setLocked(true); };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        const lock = getLock();
        setLocked((was) => {
          if (was) return was;
          if (lock?.minutes === 0) return true;
          markSeen();
          return false;
        });
      } else if (shouldLock()) setLocked(true);
    };
    const onLeave = () => setLocked((was) => { if (!was) markSeen(); return was; });
    const onShow = (e) => { if (e.persisted && shouldLock()) setLocked(true); };
    // Set, changed or removed in Settings, here or in another tab.
    const onChange = () => { if (!getLock()) { setLocked(false); setOpened(true); } };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", onLeave);
    window.addEventListener("pageshow", onShow);
    window.addEventListener("storage", onChange);
    window.addEventListener(LOCK_CHANGED, onChange);
    window.addEventListener("emovra-lock-now", lockNow);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", onLeave);
      window.removeEventListener("pageshow", onShow);
      window.removeEventListener("storage", onChange);
      window.removeEventListener(LOCK_CHANGED, onChange);
      window.removeEventListener("emovra-lock-now", lockNow);
    };
  }, []);

  function unlock() {
    markSeen();
    setLocked(false);
    setOpened(true);
  }

  return (
    <>
      {show && !opened ? null : children}
      {show && createPortal(<LockScreen onUnlock={unlock} />, document.body)}
    </>
  );
}

function LockScreen({ onUnlock }) {
  const { t, toggleLang, lang } = useLanguage();
  const box = useRef(null);
  const [view, setView] = useState("pin"); // pin | forgot | logout
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(() => Math.ceil(waitMs() / 1000));
  const [password, setPassword] = useState("");

  // Everything else on the page is hidden and can't be reached with Tab or a
  // screen reader while locked.
  useLayoutEffect(() => {
    const me = box.current;
    const others = [...document.body.children].filter((el) => el !== me && !/^(SCRIPT|STYLE)$/.test(el.tagName));
    const before = others.map((el) => [el, el.inert, el.style.visibility]);
    others.forEach((el) => { el.inert = true; el.style.visibility = "hidden"; });
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    me.focus();
    return () => {
      before.forEach(([el, inert, visibility]) => { el.inert = inert; el.style.visibility = visibility; });
      document.body.style.overflow = overflow;
    };
  }, []);

  useEffect(() => {
    if (!wait) return;
    const id = setInterval(() => setWait(Math.ceil(waitMs() / 1000)), 500);
    return () => clearInterval(id);
  }, [wait]);

  async function tryPin(pin) {
    setBusy(true);
    setMsg("");
    let ok = false;
    try { ok = await checkPin(pin); } catch { /* treated as a wrong PIN */ }
    setBusy(false);
    if (ok) return onUnlock();
    setMsg(t("appLock.wrong"));
    setWait(Math.ceil(waitMs() / 1000));
  }

  async function tryPassword(e) {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    try {
      const user = JSON.parse(localStorage.getItem("user"));
      const res = await fetch(`${API}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: user.email, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.token) {
        localStorage.setItem("token", data.token);
        removeLock();
        return onUnlock();
      }
      setMsg(t(res.status === 400 ? "appLock.wrongPassword" : "appLock.offline"));
    } catch {
      setMsg(t("appLock.offline"));
    }
    setBusy(false);
  }

  function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    clearAppStorage();
    window.location.href = "/";
  }

  const go = (v) => { setMsg(""); setPassword(""); setView(v); };

  return (
    <div className="lk-screen" ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="lk-title">
      <button type="button" className="lk-link lk-lang" onClick={toggleLang}>{lang === "en" ? "हिंदी" : "English"}</button>
      <div className="lk-box">
        {view === "pin" && (
          <>
            <h1 id="lk-title">{t("appLock.enter")}</h1>
            <PinPad onComplete={tryPin} disabled={busy || wait > 0} />
            <p className="lk-msg" role="alert">{wait > 0 ? t("appLock.wait", { n: wait }) : msg}</p>
            <button type="button" className="lk-link" onClick={() => go("forgot")}>{t("appLock.forgot")}</button>
          </>
        )}
        {view === "forgot" && (
          <>
            <h1 id="lk-title">{t("appLock.forgot")}</h1>
            <p>{t("appLock.forgotBody")}</p>
            <form onSubmit={tryPassword}>
              <input type="password" autoComplete="current-password" autoFocus value={password}
                onChange={(e) => setPassword(e.target.value)} placeholder={t("appLock.password")} aria-label={t("appLock.password")} />
              <button type="submit" className="lk-main" disabled={!password || busy}>{t(busy ? "appLock.checking" : "appLock.open")}</button>
            </form>
            <p className="lk-msg" role="alert">{msg}</p>
            <button type="button" className="lk-link" onClick={() => go("logout")}>{t("appLock.noPassword")}</button>
            <button type="button" className="lk-link" onClick={() => go("pin")}>{t("appLock.back")}</button>
          </>
        )}
        {view === "logout" && (
          <>
            <h1 id="lk-title">{t("appLock.logoutTitle")}</h1>
            <p>{t("appLock.logoutBody")}</p>
            <button type="button" className="lk-main" onClick={logout}>{t("appLock.logout")}</button>
            <button type="button" className="lk-link" onClick={() => go("forgot")}>{t("appLock.back")}</button>
          </>
        )}
      </div>
      {/* Always reachable: nobody should need a PIN to get help. */}
      <a className="lk-help" href="tel:14416">{t("appLock.help")}</a>
    </div>
  );
}
