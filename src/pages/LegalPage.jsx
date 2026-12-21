import { useNavigate } from "react-router-dom";
import { useLanguage } from "../i18n/LanguageContext.jsx";

// Shared layout for the Privacy Policy and Terms pages, in the Emovra palette.
// Each page passes its text in both languages; the student's language choice
// (the same toggle as the rest of the app) picks which one shows.
const C = { bg: "#F6F3E1", card: "#FFFFFF", ink: "#2F3A2C", soft: "#4b5446", green: "#3A5230", line: "#CCCEB0", peach: "#F2B48C" };

export default function LegalPage({ content }) {
  const navigate = useNavigate();
  const { lang, toggleLang } = useLanguage();
  const c = content[lang] || content.en;

  return (
    <div style={{ minHeight: "100vh", background: C.bg, color: C.ink, padding: "40px 20px" }}>
      <div style={{ maxWidth: 760, margin: "0 auto", background: C.card, borderRadius: 18, padding: "28px 28px 36px", boxShadow: "0 6px 0 #B5C0A2" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 20 }}>
          <button onClick={() => navigate(-1)} style={{ background: "transparent", border: `1.5px solid ${C.line}`, color: C.ink, padding: "8px 16px", borderRadius: 999, cursor: "pointer", fontSize: 12 }}>
            ← {c.back}
          </button>
          <button onClick={toggleLang} style={{ background: "transparent", border: `1.5px solid ${C.line}`, color: C.green, padding: "8px 14px", borderRadius: 999, cursor: "pointer", fontSize: 12, fontWeight: 600 }}>
            {lang === "en" ? "हिंदी" : "English"}
          </button>
        </div>
        <h1 style={{ fontSize: 28, color: C.green, margin: 0 }}>{c.title}</h1>
        <p style={{ fontSize: 12, color: C.soft, opacity: 0.8 }}>{c.updated}</p>
        {c.sections.map((s) => (
          <div key={s.title} style={{ marginTop: 26 }}>
            <h2 style={{ fontSize: 18, color: C.green, marginBottom: 8 }}>{s.title}</h2>
            <div style={{ fontSize: 14, lineHeight: 1.75, color: C.soft }}>
              {s.body.map((para, i) => (
                <p key={i} style={{ marginTop: i ? 8 : 0, ...(s.highlight ? { background: "#FBEDE0", borderLeft: `4px solid ${C.peach}`, padding: "10px 12px", borderRadius: 8 } : {}) }}>{para}</p>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
