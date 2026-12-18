// Which look the main app uses: the frame around the tabs (background, tab
// style, main card). Chosen in Settings and kept on this device only.
export const LOOKS = [
  { id: "basic", label: "Basic", icon: "smiley-star", hint: "Clean and simple" },
  { id: "journal", label: "Journal", icon: "pink-bow", hint: "An open diary page" },
  { id: "cozy", label: "Cozy", icon: "pink-hibiscus", hint: "Big friendly cards" },
  { id: "pinboard", label: "Pinboard", icon: "red-pin", hint: "Notes on a corkboard" },
];

const KEY = "emovra_app_look";

export function getAppLook() {
  try {
    const v = localStorage.getItem(KEY);
    return LOOKS.some((l) => l.id === v) ? v : "basic";
  } catch {
    return "basic";
  }
}

export function setAppLook(id) {
  if (!LOOKS.some((l) => l.id === id)) return;
  try { localStorage.setItem(KEY, id); } catch { /* storage off: nothing to keep */ }
}
