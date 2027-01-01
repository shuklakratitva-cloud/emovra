import { API_BASE } from '../config/api.js';

// The student's side of "Talk to a volunteer" (backend/routes/support.js).
export async function callSupport(path, options = {}) {
  const res = await fetch(`${API_BASE}/support${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${localStorage.getItem('token')}`,
      ...(options.headers || {}),
    },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.msg || body.error || 'Something went wrong');
  return body;
}

// Which message the student last had on screen (just its id, no text).
const SEEN = 'emovra_chat_seen';
export function markChatSeen(id) {
  if (!id) return;
  try { localStorage.setItem(SEEN, id); } catch { /* private mode */ }
}
export function isChatSeen(id) {
  try { return localStorage.getItem(SEEN) === id; } catch { return false; }
}
