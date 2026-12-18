import React from "react";
import * as Sentry from "@sentry/react";
import { translations } from "../i18n/translations.js";

function errT(key) {
  let lang = "en";
  try {
    lang = localStorage.getItem("emovra_lang") || "en";
  } catch {}
  return translations[lang]?.[key] ?? translations.en[key] ?? key;
}

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, showDetails: false };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error("App crashed:", error, info);
    if (import.meta.env.VITE_SENTRY_DSN) Sentry.captureException(error, { extra: info });
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ minHeight: "100vh", background: "var(--surface)", color: "var(--text)", display: "flex", alignItems: "center", justifyContent: "center", padding: 24, fontFamily: "system-ui" }}>
          <div style={{ maxWidth: 440, textAlign: "center" }}>
            <h2 style={{ margin: "0 0 8px" }}>{errT("errorBoundary.title")}</h2>
            <p style={{ opacity: 0.75, fontSize: 14, lineHeight: 1.6 }}>
              {errT("errorBoundary.message")}
            </p>
            <button
              onClick={() => window.location.reload()}
              style={{ padding: "10px 24px", borderRadius: 999, border: "none", background: "var(--accent)", color: "#000", fontWeight: 700, cursor: "pointer", marginTop: 16 }}
            >
              {errT("errorBoundary.reload")}
            </button>

            <div style={{ marginTop: 28, paddingTop: 20, borderTop: "0.5px solid color-mix(in srgb, var(--accent-ink) 24%, transparent)" }}>
              <p style={{ fontSize: 13, fontWeight: 600, margin: "0 0 6px" }}>
                {errT("errorBoundary.crisisPrompt")}
              </p>
              <p style={{ fontSize: 13, lineHeight: 1.8, margin: 0 }}>
                <b>Tele-MANAS: 14416</b> &nbsp;|&nbsp; <b>Kiran: 1800-599-0019</b> &nbsp;|&nbsp; <b>AASRA: 1800-233-3330</b>
              </p>
            </div>

            <button
              onClick={() => this.setState((s) => ({ showDetails: !s.showDetails }))}
              style={{ marginTop: 20, background: "transparent", border: "none", color: "var(--muted)", fontSize: 11, cursor: "pointer", textDecoration: "underline" }}
            >
              {this.state.showDetails ? errT("errorBoundary.hideDetails") : errT("errorBoundary.showDetails")}
            </button>
            {this.state.showDetails && (
              <p style={{ marginTop: 8, fontSize: 11, opacity: 0.5, wordBreak: "break-word" }}>{this.state.error?.message}</p>
            )}
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
