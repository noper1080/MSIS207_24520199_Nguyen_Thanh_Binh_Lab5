const API_URL = import.meta.env.VITE_API_URL;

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
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error ?? `Request failed (${response.status})`);
  return data;
}
