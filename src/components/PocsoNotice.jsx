import { useLanguage } from "../i18n/LanguageContext.jsx";

// Shown before a student writes anywhere a person may read it (check-in,
// voice, volunteer chat). Names the one legal exception to confidentiality
// so nobody is surprised by it later. Full wording is in the Privacy Policy.
export default function PocsoNotice({ style }) {
  const { t } = useLanguage();
  return (
    <p
      role="note"
      style={{
        fontSize: 12,
        lineHeight: 1.5,
        margin: "0 0 10px",
        padding: "8px 12px",
        borderRadius: 10,
        background: "color-mix(in srgb, var(--accent-ink, #3A5230) 8%, transparent)",
        color: "var(--text)",
        ...style,
      }}
    >
      🔒 {t("pocso.notice")}{" "}
      <a href="/privacy-policy" target="_blank" rel="noopener noreferrer" style={{ color: "var(--accent-ink)", fontWeight: 600 }}>
        {t("pocso.learnMore")}
      </a>
    </p>
  );
}
