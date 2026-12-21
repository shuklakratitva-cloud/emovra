import { useNavigate } from "react-router-dom";
import { useLanguage } from "../i18n/LanguageContext.jsx";

const TEXT = {
  en: {
    title: "Page not found",
    body: "This page doesn't exist, or the link may be out of date. Nothing to worry about - let's get you back.",
    home: "Go to homepage",
    open: "Open Emovra",
    help: "If you need to talk to someone right now:",
  },
  hi: {
    title: "पेज नहीं मिला",
    body: "यह पेज मौजूद नहीं है, या लिंक पुराना हो सकता है। चिंता की कोई बात नहीं - चलिए आपको वापस ले चलते हैं।",
    home: "होमपेज पर जाएं",
    open: "Emovra खोलें",
    help: "अगर आपको अभी किसी से बात करनी है:",
  },
};

export default function NotFound() {
  const navigate = useNavigate();
  const { lang } = useLanguage();
  const x = TEXT[lang] || TEXT.en;

  return (
    <div style={{ minHeight: "100vh", background: "#F6F3E1", color: "#2F3A2C", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "40px 20px", textAlign: "center" }}>
      <img src="/stickers/mix/blue-butterfly.webp" alt="" aria-hidden="true" style={{ width: 84, marginBottom: 8, filter: "drop-shadow(0 4px 6px rgba(0,0,0,.18))" }} />
      <h1 style={{ fontSize: 32, color: "#3A5230", margin: 0 }}>{x.title}</h1>
      <p style={{ fontSize: 14, color: "#4b5446", marginTop: 10, maxWidth: 420, lineHeight: 1.6 }}>{x.body}</p>
      <div style={{ display: "flex", gap: 12, marginTop: 24, flexWrap: "wrap", justifyContent: "center" }}>
        <button onClick={() => navigate("/")} style={{ background: "#F2B48C", color: "#2F3A2C", border: "2px solid #2F3A2C", padding: "12px 24px", borderRadius: 999, fontWeight: 700, fontSize: 13, cursor: "pointer" }}>
          {x.home}
        </button>
        <button onClick={() => navigate("/app")} style={{ background: "transparent", border: "1.5px solid #CCCEB0", color: "#3A5230", padding: "12px 24px", borderRadius: 999, fontSize: 13, fontWeight: 600, cursor: "pointer" }}>
          {x.open}
        </button>
      </div>
      <div style={{ marginTop: 40, fontSize: 12, color: "#4b5446", borderTop: "1px solid #CCCEB0", paddingTop: 20, maxWidth: 420 }}>
        {x.help} Tele-MANAS <b>14416</b> · Kiran <b>1800-599-0019</b> · AASRA <b>1800-233-3330</b>
      </div>
    </div>
  );
}
