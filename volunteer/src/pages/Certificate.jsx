import { useLang } from "../i18n.jsx";

/**
 * Volunteering certificate. Unlocks after the training and a set number of
 * finished tickets. "Download" opens the print dialog; choosing
 * "Save as PDF" there gives a PDF. Only the certificate is printed.
 */
export default function Certificate({ me }) {
  const { t, lang } = useLang();
  if (!me) return <p className="muted">{t("Loading…")}</p>;
  const c = me.certificate || { needed: 10, trained: false, eligible: false, id: "" };
  const helped = Math.min(me.helped || 0, c.needed);
  const locale = lang === "hi" ? "hi-IN" : "en-IN";
  const today = new Date().toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric" });

  return (
    <>
      <div className="main-head no-print">
        <div>
          <h1>{t("My certificate")}</h1>
          <p className="muted" style={{ margin: "6px 0 0" }}>
            {t("Finish the training and help {n} students to earn your Emovra volunteering certificate.", { n: c.needed })}
          </p>
        </div>
      </div>

      <div className="card no-print" style={{ marginBottom: 16 }}>
        <p style={{ marginTop: 0 }}><b>{t("Volunteering with Emovra is unpaid.")}</b> {t("The certificate recognises your time and care. It is not a job or a paid role.")}</p>
        <div className="cert-steps">
          <div className={`cert-step ${c.trained ? "done" : ""}`}>
            <span>{c.trained ? "✓" : "1"}</span>{t("Training passed")}
          </div>
          <div className={`cert-step ${helped >= c.needed ? "done" : ""}`}>
            <span>{helped >= c.needed ? "✓" : "2"}</span>
            {t("Students helped: {x} of {n}", { x: helped, n: c.needed })}
            <div className="cert-bar"><i style={{ width: `${(helped / c.needed) * 100}%` }} /></div>
          </div>
        </div>
        <p className="small muted" style={{ marginBottom: 0 }}>{t("A ticket counts when you send its resource or pass the chat to the team.")}</p>
      </div>

      {c.eligible ? (
        <>
          <div className="certificate" role="img" aria-label={t("Emovra volunteering certificate")}>
            <img className="cert-sticker" src="/stickers/sunflower.webp" alt="" />
            <div className="cert-brand">🌱 EMOVRA</div>
            <div className="cert-kicker">{t("Certificate of Volunteering")}</div>
            <p className="cert-small">{t("This is to certify that")}</p>
            <div className="cert-name">{me.name || t("volunteer")}</div>
            <p className="cert-text">
              {t("completed Emovra's volunteer training and gave their time, unpaid, to listen to and support {n} students who reached out for help.", { n: me.helped || 0 })}
            </p>
            <div className="cert-foot">
              <div><b>{today}</b><span>{t("Date")}</span></div>
              <div><b>{c.id}</b><span>{t("Certificate ID")}</span></div>
              <div><b>{t("The Emovra team")}</b><span>emovra.pages.dev</span></div>
            </div>
          </div>
          <div className="no-print" style={{ display: "flex", gap: 8, marginTop: 14 }}>
            <button className="btn" onClick={() => window.print()}>{t("Download (PDF)")}</button>
            <span className="small muted" style={{ alignSelf: "center" }}>{t("Choose “Save as PDF” in the print window.")}</span>
          </div>
        </>
      ) : (
        <div className="card empty no-print">
          <img src="/stickers/smiley-star.webp" alt="" />
          <h3 className="serif" style={{ fontSize: 26 }}>{t("Not unlocked yet")}</h3>
          <p className="muted small">{t("Keep going — your certificate appears here when both steps are done.")}</p>
        </div>
      )}
    </>
  );
}
