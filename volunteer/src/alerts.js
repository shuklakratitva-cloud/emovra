import { api } from "./api.js";

const supported = () => typeof window !== "undefined" && "Notification" in window;

export function alertsState() {
  if (!supported()) return "unsupported";
  return Notification.permission; // "default" | "granted" | "denied"
}

function urlBase64ToUint8Array(base64) {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
}

/**
 * Ask permission, then (if the server has push set up) subscribe this browser
 * so alerts arrive even when the site is closed. Returns "push", "tab" or a
 * reason it couldn't.
 */
export async function enableAlerts() {
  if (!supported()) return "unsupported";
  const perm = await Notification.requestPermission();
  if (perm !== "granted") return perm;
  try {
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) return "tab";
    const reg = await navigator.serviceWorker.register("/sw.js");
    await navigator.serviceWorker.ready;
    const { key } = await api("/push/vapid-public-key");
    if (!key) return "tab";
    const sub =
      (await reg.pushManager.getSubscription()) ||
      (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(key) }));
    const json = sub.toJSON();
    await api("/push/subscribe", { method: "POST", body: { endpoint: json.endpoint, keys: json.keys, app: "volunteer" } });
    return "push";
  } catch {
    // Server push isn't configured, or the browser refused: alerts still work while the site is open.
    return "tab";
  }
}

let ctx = null;
/** A soft two-note chime. Louder third note for RED. */
export function chime(urgent = false) {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = ctx || new AC();
    if (ctx.state === "suspended") ctx.resume();
    const notes = urgent ? [659, 880, 1047] : [659, 880];
    notes.forEach((f, i) => {
      const t = ctx.currentTime + i * 0.18;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "sine";
      o.frequency.value = f;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(urgent ? 0.22 : 0.14, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
      o.connect(g).connect(ctx.destination);
      o.start(t);
      o.stop(t + 0.65);
    });
  } catch {
    /* no sound on this device */
  }
}

/** Shows a system notification while the tab is in the background. */
export function notifyNow(title, body) {
  if (alertsState() !== "granted" || !document.hidden) return;
  try {
    const n = new Notification(title, { body, icon: "/favicon.png", tag: "emovra-ticket", renotify: true });
    n.onclick = () => { window.focus(); n.close(); };
  } catch {
    /* some mobile browsers only allow notifications from the service worker */
  }
}
