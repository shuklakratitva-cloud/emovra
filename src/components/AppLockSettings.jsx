import { useState } from "react";
import { useLanguage } from "../i18n/LanguageContext.jsx";
import { checkPin, getLock, isEasyPin, removeLock, setLockMinutes, setPin, waitMs } from "../utils/appLock.js";
import PinPad from "./PinPad.jsx";
import "./AppLock.css";

// Settings > App lock.
// step: null | "new" | "again" | "change" | "off" (the last two ask for the current PIN)
export default function AppLockSettings() {
  const { t } = useLanguage();
  const [lock, setLock] = useState(getLock);
  const [step, setStep] = useState(null);
  const [first, setFirst] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const start = (s) => { setMsg(""); setFirst(""); setStep(s); };

  async function onPin(pin) {
    setMsg("");
    if (step === "new") {
      if (isEasyPin(pin)) return setMsg(t("appLock.tooEasy"));
      setFirst(pin);
      return setStep("again");
    }
    if (step === "again" && pin !== first) {
      start("new");
      return setMsg(t("appLock.noMatch"));
    }
    setBusy(true);
    try {
      if (step === "again") {
        await setPin(pin);
        start(null);
        setMsg(t("appLock.saved"));
      } else if (await checkPin(pin)) {
        if (step === "change") start("new");
        else {
          removeLock();
          start(null);
          setMsg(t("appLock.removed"));
        }
      } else {
        const s = Math.ceil(waitMs() / 1000);
        setMsg(s ? t("appLock.wait", { n: s }) : t("appLock.wrong"));
      }
    } catch {
      setMsg(t("appLock.failed"));
    }
    setLock(getLock());
    setBusy(false);
  }

  return (
    <div className="lk-settings" id="app-lock">
      <h3>{t("appLock.heading")}</h3>
      <p>{t("appLock.about")}</p>

      {!step && !lock && <button type="button" className="lk-main" onClick={() => start("new")}>{t("appLock.setUp")}</button>}

      {!step && lock && (
        <>
          <div className="lk-label" id="lk-when">{t("appLock.when")}</div>
          <div className="lk-row" role="group" aria-labelledby="lk-when">
            {[[0, "appLock.now"], [1, "appLock.min1"], [5, "appLock.min5"], [15, "appLock.min15"]].map(([m, k]) => (
              <button type="button" key={m} className="lk-chip" aria-pressed={lock.minutes === m}
                onClick={() => { setLockMinutes(m); setLock(getLock()); }}>{t(k)}</button>
            ))}
          </div>
          <div className="lk-row">
            <button type="button" className="lk-main" onClick={() => window.dispatchEvent(new Event("emovra-lock-now"))}>{t("appLock.lockNow")}</button>
            <button type="button" className="lk-chip" onClick={() => start("change")}>{t("appLock.change")}</button>
            <button type="button" className="lk-chip" onClick={() => start("off")}>{t("appLock.turnOff")}</button>
          </div>
        </>
      )}

      {step && (
        <div className="lk-setup">
          <strong>{t({ new: "appLock.choose", again: "appLock.again", change: "appLock.current", off: "appLock.current" }[step])}</strong>
          <PinPad key={step} onComplete={onPin} disabled={busy} />
          <button type="button" className="lk-link" onClick={() => start(null)}>{t("appLock.cancel")}</button>
        </div>
      )}
      <p className="lk-msg" role="status">{msg}</p>
    </div>
  );
}
