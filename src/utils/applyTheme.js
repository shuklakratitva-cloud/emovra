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

// WCAG contrast ratio between two colours (1 = none, 21 = black on white).
function rgbOf(color) {
  const c = String(color).trim();
  if (c.startsWith("#")) {
    const h = c.length === 4 ? c.slice(1).split("").map((x) => x + x).join("") : c.slice(1, 7);
    return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  }
  return (c.match(/[\d.]+/g) || [0, 0, 0]).slice(0, 3).map(Number);
}
function luminance(color) {
  const [r, g, b] = rgbOf(color).map((v) => {
    const x = v / 255;
    return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a, b) {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}
// Text sits on both the page background and the cards. If the colour a
// student picked is hard to read on either (say dark text on dark cards),
// use whichever of their colour, a dark ink or a light cream reads best on both.
function readable(preferred, bg, card) {
  const worst = (c) => Math.min(contrast(c, bg), contrast(c, card));
  if (worst(preferred) >= 4.5) return preferred;
  return [preferred, "#1F2A1C", "#FFFDF6"].reduce((best, c) => (worst(c) > worst(best) ? c : best));
}

export function applyThemeVars(theme) {
  const raw = theme || DEFAULT_THEME;
  const t = { ...raw, text: readable(raw.text || "#2F3A2C", raw.bg, raw.card || raw.bg) };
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
  let accentInk = t.accentInk || (light && accentIsLight ? t.text : t.accent);
  // Headings use this ink: keep it readable on the page and the cards too.
  if (Math.min(contrast(accentInk, t.bg), contrast(accentInk, t.card || t.bg)) < 3) accentInk = t.text;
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
    /* offline or server down: keep the default colours */
  }
}
