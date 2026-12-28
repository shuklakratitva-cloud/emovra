// App lock: a 4-digit PIN for students who share a phone or computer.
//
// What it is: a door on this device's copy of Emovra. It keeps out someone who
// picks up the phone. It is NOT encryption: a 4-digit PIN can't protect the
// data from a person with developer tools, so the UI never claims that.
//
// The PIN itself is never stored, only a salted PBKDF2 hash of it, and it
// never leaves the device.
const KEY = "emovra_app_lock"; // also listed in storage.js so logout clears it
const SEEN = "emovra_lock_seen"; // sessionStorage: when this tab was last open and unlocked
const ITERATIONS = 150000;
const FREE_TRIES = 5;

export const PIN_LENGTH = 4;
export const LOCK_CHANGED = "emovra-lock-changed";

const hex = (buf) => Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");

async function hashPin(pin, saltHex, iterations) {
  const salt = Uint8Array.from(saltHex.match(/../g), (h) => parseInt(h, 16));
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(pin), "PBKDF2", false, ["deriveBits"]);
  return hex(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations }, key, 256));
}

function currentUserId() {
  try {
    const u = JSON.parse(localStorage.getItem("user") || "null");
    return u?.id || u?._id || u?.email || null;
  } catch {
    return null;
  }
}

function read() {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "null");
  } catch {
    return null;
  }
}
function write(lock) {
  localStorage.setItem(KEY, JSON.stringify(lock));
}

// The lock belongs to one student. It checks `user`, not `token`: when a
// session expires the token goes but that student's words stay on screen.
export function getLock() {
  const lock = read();
  const uid = currentUserId();
  return lock?.hash && uid && lock.uid === uid ? lock : null;
}

export const isEasyPin = (pin) =>
  /^(\d)\1+$/.test(pin) || "0123456789".includes(pin) || "9876543210".includes(pin);

export async function setPin(pin) {
  const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
  const hash = await hashPin(pin, salt, ITERATIONS);
  write({ uid: currentUserId(), salt, hash, iterations: ITERATIONS, minutes: getLock()?.minutes ?? 1, fails: 0, until: 0 });
  markSeen();
  window.dispatchEvent(new Event(LOCK_CHANGED));
}

export function removeLock() {
  localStorage.removeItem(KEY);
  window.dispatchEvent(new Event(LOCK_CHANGED));
}

export function setLockMinutes(minutes) {
  const lock = getLock();
  if (lock) write({ ...lock, minutes });
}

export const waitMs = () => Math.max(0, (getLock()?.until || 0) - Date.now());

// Wrong PINs only ever cost time (30s, then 1, 2, up to 5 minutes). Nothing is
// erased, so a sibling guessing can't destroy a student's data.
export async function checkPin(pin) {
  const lock = getLock();
  if (!lock) return true;
  if (waitMs() > 0) return false;
  const ok = (await hashPin(pin, lock.salt, lock.iterations)) === lock.hash;
  const now = getLock() || lock;
  if (ok) {
    write({ ...now, fails: 0, until: 0 });
    return true;
  }
  const fails = (now.fails || 0) + 1;
  const wait = fails >= FREE_TRIES ? Math.min(30000 * 2 ** (fails - FREE_TRIES), 300000) : 0;
  write({ ...now, fails, until: wait ? Date.now() + wait : 0 });
  return false;
}

export function markSeen() {
  try { sessionStorage.setItem(SEEN, String(Date.now())); } catch { /* private mode */ }
}
export function forgetSeen() {
  try { sessionStorage.removeItem(SEEN); } catch { /* private mode */ }
}

// Has this tab been away longer than the student allows? The 5s floor stops
// Emovra's own full-page loads (Launch, logout) counting as "leaving".
export function shouldLock() {
  const lock = getLock();
  if (!lock) return false;
  let seen = 0;
  try { seen = Number(sessionStorage.getItem(SEEN)) || 0; } catch { /* private mode */ }
  const away = Date.now() - seen;
  return away < 0 || away > Math.max((lock.minutes ?? 1) * 60000, 5000);
}
