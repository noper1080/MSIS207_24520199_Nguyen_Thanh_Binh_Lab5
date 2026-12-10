// Tolerate a trailing slash pasted into the hosting dashboard ("https://api.example/" + "/api/..." would 404).
const API_URL = (import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '');

/** Reads a JSON body and turns a non-2xx response into an Error carrying the server's `{ error }`. */
async function readJson(response) {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error ?? `Request failed (${response.status})`);
    error.status = response.status;
    throw error;
  }
  return data;
}

/**
 * GET all reels, newest first.
 * @param {AbortSignal} signal
 */
export async function fetchReels(signal) {
  return readJson(await fetch(`${API_URL}/api/v2/reels`, { signal }));
}

/**
 * Endorse a reel once as the signed-in user. Resolves to the updated reel; a repeat vote
 * rejects with an Error whose `status` is 409.
 * @param {string} reelId
 * @param {string} token Firebase ID token
 * @param {AbortSignal} signal
 */
export async function endorseReel(reelId, token, signal) {
  const response = await fetch(`${API_URL}/api/v2/reels/${encodeURIComponent(reelId)}/endorse`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}` },
    signal,
  });
  return readJson(response);
}

/**
 * POST a chat message as the signed-in user. The token is passed in per call and never stored.
 * @param {{ roomId: string, text: string, role?: 'user' | 'agent' }} body
 * @param {string} token Firebase ID token
 * @param {AbortSignal} [signal]
 */
export async function postChatMessage({ roomId, text, role = 'user' }, token, signal) {
  const response = await fetch(`${API_URL}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ roomId, text, role }),
    signal,
  });
  return readJson(response);
}
