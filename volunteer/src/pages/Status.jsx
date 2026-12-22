import PublicSide from "../components/PublicSide.jsx";
import { useLang } from "../i18n.jsx";

export default function Status({ application, onReapply, onRefresh, onSignOut }) {
  const { t, lang } = useLang();
  const locale = lang === "hi" ? "hi-IN" : undefined;
  const rejected = application.status === "REJECTED";
  const sent = new Date(application.createdAt).toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" });

  return (
    <div className="public">
      <PublicSide title={<h1>{rejected ? <>{t("Not quite")} <em>{t("yet.")}</em></> : <>{t("Thank you for")} <em>{t("applying.")}</em></>}</h1>}>
        <p>{rejected ? t("Read the note, fix what it asks for, and send your application again.") : t("The Emovra team reads every application by hand. This page updates by itself once you're approved.")}</p>
      </PublicSide>
      <main className="public-main">
        <div className="card">
          <span className={`tag ${rejected ? "red" : "plain"}`}>{rejected ? t("Not approved") : t("Waiting for review")}</span>
          <h2 className="section-title" style={{ marginTop: 12 }}>{application.qualificationTitle}</h2>
          <p className="muted small" style={{ marginTop: 0 }}>{t("Sent {date}", { date: sent })} · {application.certificate?.fileName}</p>

          {rejected ? (
            <>
              {application.reviewNote && <div className="alert info"><b>{t("Note from the Emovra team:")}</b> {application.reviewNote}</div>}
              <button className="btn block" onClick={onReapply}>{t("Apply again")}</button>
            </>
          ) : (
            <>
              <ul className="small" style={{ paddingLeft: 18 }}>
                <li>{t("We check your certificate and what you wrote.")}</li>
                <li>{t("If we need anything else, we'll email {email}.", { email: application.email })}</li>
                <li>{t("Once approved, your volunteer space opens on this site.")}</li>
              </ul>
              <button className="btn ghost block" onClick={onRefresh}>{t("Check again")}</button>
            </>
          )}
          <p style={{ textAlign: "center", marginBottom: 0 }}>
            <button className="linkish small" onClick={onSignOut}>{t("Sign out")}</button>
          </p>
        </div>
      </main>
    </div>
  );
}

