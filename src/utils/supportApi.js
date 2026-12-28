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
