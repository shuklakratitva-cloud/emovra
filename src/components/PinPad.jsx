import { useEffect, useState } from "react";
import { useLanguage } from "../i18n/LanguageContext.jsx";
import { PIN_LENGTH } from "../utils/appLock.js";
import "./AppLock.css";

// Dots + number keys. Calls onComplete(pin) when the last digit goes in; the
// pad then clears itself. Also takes digits from a real keyboard.
export default function PinPad({ onComplete, disabled }) {
  const { t } = useLanguage();
  const [pin, setPin] = useState("");

  function press(d) {
    if (disabled || pin.length >= PIN_LENGTH) return;
    const next = pin + d;
    setPin(next);
    if (next.length === PIN_LENGTH) {
      // Let the last dot fill before the answer comes back.
      setTimeout(() => { setPin(""); onComplete(next); }, 120);
    }
  }
  const back = () => setPin((p) => (p.length < PIN_LENGTH ? p.slice(0, -1) : p));

  useEffect(() => {
    function onKey(e) {
      if (e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || "")) return;
      if (/^\d$/.test(e.key)) { e.preventDefault(); press(e.key); }
      else if (e.key === "Backspace") { e.preventDefault(); back(); }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <div className="lk-pad">
      <div className="lk-dots" role="status" aria-label={t("appLock.digits", { n: pin.length })}>
        {Array.from({ length: PIN_LENGTH }, (_, i) => <span key={i} className={i < pin.length ? "on" : ""} />)}
      </div>
      <div className="lk-keys">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
          <button type="button" key={n} disabled={disabled} onClick={() => press(String(n))}>{n}</button>
        ))}
        <span />
        <button type="button" disabled={disabled} onClick={() => press("0")}>0</button>
        <button type="button" className="lk-back" disabled={disabled} onClick={back} aria-label={t("appLock.delete")}>⌫</button>
      </div>
    </div>
  );
}
