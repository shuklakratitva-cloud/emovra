import { useEffect, useState } from "react";
import TalkToVolunteer from "./TalkToVolunteer.jsx";
import { callSupport, isChatSeen } from "../utils/supportApi.js";
import { useLanguage } from "../i18n/LanguageContext.jsx";

// "Talk to a volunteer" as a chat bubble in the bottom-right corner.
// Closed: a small round button. Open: a compact panel holding the same
// request / waiting / chat flow as before (TalkToVolunteer).
export default function VolunteerBubble({ raised = false }) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [news, setNews] = useState(false); // a reply, or something sent, is waiting

  // While closed, look once a minute so a reply is noticed.
  useEffect(() => {
    if (open || !localStorage.getItem("token")) return;
    let on = true;
    const look = () => callSupport("/mine")
      .then((r) => on && setNews(Boolean(r.result || (r.ticket?.latest && !isChatSeen(r.ticket.latest)))))
      .catch(() => {});
    look();
    const id = setInterval(look, 60000);
    return () => { on = false; clearInterval(id); };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <style>{`
        .vb-wrap{position:fixed;right:18px;bottom:${raised ? 96 : 20}px;z-index:900;display:flex;flex-direction:column;align-items:flex-end;gap:10px}
        .vb-btn{width:56px;height:56px;border-radius:50%;border:2px solid #2F3A2C;background:#F2B48C;color:#2F3A2C;font-size:24px;cursor:pointer;box-shadow:3px 3px 0 #3A5230;display:grid;place-items:center;transition:transform .15s}
        .vb-btn:hover{transform:translateY(-2px)}
        .vb-dot{position:absolute;top:-2px;right:-2px;width:16px;height:16px;border-radius:50%;background:#B42318;border:2px solid #FFFDF6;pointer-events:none}
        .vb-label{position:absolute;right:66px;bottom:14px;white-space:nowrap;background:#FFFDF6;color:#2F3A2C;border:1px solid #CCCEB0;border-radius:999px;padding:5px 11px;font-size:12px;font-weight:600;box-shadow:0 2px 6px rgba(0,0,0,.08)}
        .vb-panel{width:min(340px,calc(100vw - 36px));max-height:min(70vh,520px);overflow:auto;border-radius:16px;box-shadow:0 12px 32px rgba(0,0,0,.18);background:var(--card-bg,#fff);border:1px solid var(--border,rgba(47,58,44,.14))}
        .vb-panel .ttv{border:none;box-shadow:none;padding-top:2px}
        .vb-panel .ttv{max-width:none;margin:0}
        .vb-panel .sc{max-height:none;margin-bottom:10px}
        .vb-panel .sc-log{flex:none;min-height:80px;max-height:clamp(80px,calc(70vh - 270px),260px)}
        .vb-panel .sc-bubble p{font-size:14px;color:#2F3A2C}
        .vb-head{display:flex;justify-content:flex-end;margin-bottom:-6px}
        .vb-x{background:transparent;border:none;font-size:20px;cursor:pointer;color:var(--muted,#5B6656);padding:4px 8px}
        @media (max-width:640px){.vb-label{display:none}}
      `}</style>
      <div className="vb-wrap">
        {open && (
          <div className="vb-panel" role="dialog" aria-label={t("ttv.title")}>
            <div className="vb-head">
              <button className="vb-x" onClick={() => setOpen(false)} aria-label={t("sc.close")}>×</button>
            </div>
            <TalkToVolunteer />
          </div>
        )}
        <div style={{ position: "relative" }}>
          {!open && <span className="vb-label">{t(news ? "ttv.news" : "ttv.title")}</span>}
          <button className="vb-btn" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label={t(!open && news ? "ttv.news" : "ttv.button")}>
            {open ? "×" : "💬"}
          </button>
          {!open && news && <span className="vb-dot" aria-hidden="true" />}
        </div>
      </div>
    </>
  );
}
