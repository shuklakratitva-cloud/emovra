import { API_BASE as API } from "../config/api.js";
const DEFAULT_THEME = {
  id: "emovra-garden",
  bg: "#F6F3E1",
  card: "#FFFFFF",
  accent: "#F2B48C",
  text: "#2F3A2C",
  accentInk: "#3A5230",
};

// Rough brightness of a colour string ("#rrggbb", "#rgb" or "rgb(a)(...)"),
// 0-255. Used to tell light themes from dark ones.
function brightness(color) {
  try {
    let r, g, b;
    const c = String(color).trim();
    if (c.startsWith("#")) {
      const h = c.length === 4 ? c.slice(1).split("").map((x) => x + x).join("") : c.slice(1, 7);
      r = parseInt(h.slice(0, 2), 16); g = parseInt(h.slice(2, 4), 16); b = parseInt(h.slice(4, 6), 16);
    } else {
      [r, g, b] = (c.match(/[\d.]+/g) || []).map(Number);
    }
    return (r * 299 + g * 587 + b * 114) / 1000;
  } catch {
    return 0;
  }
}

export function applyThemeVars(theme) {
  const t = theme || DEFAULT_THEME;
  const root = document.documentElement;
  const light = brightness(t.bg) > 150;
  const accentIsLight = brightness(t.accent) > 140;
  root.dataset.themeTone = light ? "light" : "dark";
  root.dataset.themeId = t.id || "custom";
  root.style.setProperty("--bg", t.bg);
  root.style.setProperty("--card-bg", t.card);
  root.style.setProperty("--accent", t.accent);
  root.style.setProperty("--text", t.text);
  // On a light page a pale accent (peach, gold) is too faint for text, so text
  // and lines that used to be gold use a darker "ink" instead.
  const accentInk = t.accentInk || (light && accentIsLight ? t.text : t.accent);
  root.style.setProperty("--accent-ink", accentInk);
  root.style.setProperty("--text-h", accentInk);
  root.style.setProperty("--on-accent", accentIsLight ? "#1d1d1b" : "#ffffff");
  root.style.setProperty("--muted", `color-mix(in srgb, ${t.text} ${light ? 78 : 62}%, transparent)`);
  root.style.setProperty("--border", `color-mix(in srgb, ${t.text} ${light ? 15 : 18}%, transparent)`);
  root.style.setProperty("--surface", `color-mix(in srgb, ${t.text} ${light ? 3 : 6}%, ${t.card})`);
  root.style.setProperty("--risk-green", light ? "#2F7D3C" : "#4ade80");
  root.style.setProperty("--risk-orange", light ? "#A3500B" : "#fb923c");
  root.style.setProperty("--risk-red", light ? "#B42318" : "#f87171");
  root.style.setProperty("--hc-text", light ? "#000000" : "#ffffff");
  root.style.setProperty("--hc-text-h", light ? "#1F2D1B" : "#ffe9b3");
  root.style.setProperty("--hc-border", light ? "rgba(0,0,0,0.5)" : "rgba(255,255,255,0.45)");
  root.style.setProperty("--hc-muted", light ? "#1a1a1a" : "#e5e5e5");
  // When a device-local background VIDEO is playing, BackgroundVideo owns
  // the body background and has made it transparent so the video shows
  // through. Repainting it here - which happens on every theme change -
  // would silently hide the video the person just chose.
  const videoBg = document.documentElement.dataset.evBgVideo === "1";
  if (!videoBg) {
    document.body.style.setProperty("background", t.bg, "important");
  }
  document.documentElement.style.setProperty("background", t.bg, "important");
if (t.backgroundImage && !videoBg) {
  const overlay = `linear-gradient(rgba(0,0,0,0.55), rgba(0,0,0,0.55))`;
  const bgImageValue = `${overlay}, url(${t.backgroundImage})`;
  root.style.setProperty("--bg-image", bgImageValue);
  root.dataset.bgImage = "1";
  document.body.style.setProperty("background-image", bgImageValue, "important");
  document.body.style.setProperty("background-size", "cover", "important");
  document.body.style.setProperty("background-position", "center", "important");
  document.body.style.setProperty("background-attachment", "fixed", "important");
} else {
  root.style.setProperty("--bg-image", "none");
  root.dataset.bgImage = "0";
  document.body.style.removeProperty("background-image");
  document.body.style.removeProperty("background-size");
  document.body.style.removeProperty("background-position");
  document.body.style.removeProperty("background-attachment");
}
}
// Back to the default look, e.g. after logout, so the next person on this
// device doesn't see the previous student's colours.
export function resetTheme() {
  applyThemeVars(DEFAULT_THEME);
}

export async function initTheme() {
  applyThemeVars(DEFAULT_THEME);
  const token = localStorage.getItem("token");
  if (!token) return;
  try {
    const res = await fetch(`${API}/profile/me`, { headers: { Authorization: `Bearer ${token}` } });
    const data = await res.json();
    if (data.success && data.theme) applyThemeVars(data.theme);
  } catch {
     }
}
