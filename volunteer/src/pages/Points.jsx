import { useLang } from "../i18n.jsx";

export default function Points({ me }) {
  const { t } = useLang();
  const log = me?.pointLog || [];
  return (
    <>
      <div className="main-head">
        <div>
          <h1>{t("My points")}</h1>
          <p className="muted" style={{ margin: "6px 0 0" }}>{t("Only you can see this. There's no leaderboard.")}</p>
        </div>
      </div>
      <div className="card" style={{ display: "flex", gap: 20, alignItems: "center", flexWrap: "wrap" }}>
        <img src="/stickers/smiley-star.webp" alt="" width="84" />
        <div>
          <div className="serif" style={{ fontSize: 56, lineHeight: 1, color: "var(--deep)" }}>{me?.points || 0}</div>
          <div className="muted">{t("points so far")}</div>
        </div>
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <h3 style={{ marginBottom: 8 }}>{t("How points work")}</h3>
        <ul className="small" style={{ margin: 0, paddingLeft: 18 }}>
          <li><b>+20</b> {t("for finishing the training")}</li>
          <li><b>+5</b> {t("for each resource sent inside the time window")}</li>
          <li>{t("Nothing for taking lots of tickets or being the fastest — points reward preparation and reliability, not volume.")}</li>
          <li>{t("Handing a ticket back never costs you points.")}</li>
          <li>🎓 {t("Stay active and you'll earn an Emovra volunteering certificate for your service.")} <b>{t("Volunteering is unpaid.")}</b></li>
        </ul>
      </div>

      <h3 style={{ margin: "24px 0 10px" }}>{t("History")}</h3>
      {log.length === 0 ? (
        <p className="muted small">{t("Nothing yet. Finish the training to earn your first points.")}</p>
      ) : (
        <div className="tickets">
          {log.map((p, i) => (
            <div key={i} className="ticket" style={{ borderLeftColor: "var(--sage)", padding: "12px 16px" }}>
              <span>{t(p.reason)}</span>
              <span style={{ display: "flex", gap: 12, alignItems: "center" }}>
                <span className="small muted">{new Date(p.at).toLocaleDateString()}</span>
                <span className="tag green">+{p.points}</span>
              </span>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
