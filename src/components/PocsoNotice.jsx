import { useState } from "react";
import { useLanguage } from "../i18n/LanguageContext.jsx";

// Shown before a student writes anywhere a person may read it (check-in,
// voice, volunteer chat). One short line by default; tapping it opens the
// full wording, which is also in the Privacy Policy.
export default function PocsoNotice({ style }) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  return (
    <div role="note" style={{ fontSize: 11.5, lineHeight: 1.5, margin: "0 0 10px", color: "var(--text)", opacity: 0.85, ...style }}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        style={{ background: "transparent", border: "none", padding: 0, cursor: "pointer", color: "inherit", font: "inherit", textAlign: "left" }}
      >
        🔒 {t("pocso.short")} <span style={{ textDecoration: "underline", fontWeight: 600 }}>{open ? t("pocso.less") : t("pocso.more")}</span>
      </button>
      {open && (
        <p style={{ margin: "6px 0 0", padding: "8px 10px", borderRadius: 8, background: "color-mix(in srgb, var(--accent-ink, #3A5230) 8%, transparent)" }}>
          {t("pocso.notice")}{" "}
          <a href="/privacy-policy" target="_blank" rel="noopener noreferrer" style={{ color: "inherit", fontWeight: 600 }}>
            {t("pocso.learnMore")}
          </a>
        </p>
      )}
    </div>
  );
}
