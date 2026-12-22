import { useLang, LangToggle } from "../i18n.jsx";

/** Left-hand green panel on the sign-in, apply and status pages. */
export default function PublicSide({ title, children }) {
  const { t } = useLang();
  return (
    <aside className="public-side">
      <img className="sticker" src="/stickers/sunflower.webp" alt="" style={{ width: 110, right: 36, top: 30, transform: "rotate(10deg)" }} />
      <img className="sticker" src="/stickers/blue-butterfly.webp" alt="" style={{ width: 96, right: 40, bottom: 160, transform: "rotate(-12deg)" }} />
      <img className="sticker" src="/stickers/pink-bow.webp" alt="" style={{ width: 80, right: 36, bottom: 40, transform: "rotate(-8deg)" }} />
      <div className="brand">
        <span aria-hidden="true">🌱</span>
        EMOVRA <small>{t("Volunteers")}</small>
        <LangToggle dark />
      </div>
      <div style={{ margin: "40px 0" }}>
        {title}
        {children}
      </div>
      <p className="small" style={{ opacity: 0.8 }}>
        {t("In danger right now? Call")} <b>Tele-MANAS 14416</b> {t("or")} <b>Kiran 1800-599-0019</b>.
      </p>
    </aside>
  );
}
