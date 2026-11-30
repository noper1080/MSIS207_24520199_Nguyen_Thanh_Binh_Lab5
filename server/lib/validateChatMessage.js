import { ROOM_IDS } from './rooms.js';

const MAX_TEXT = 500;
const ROLES = ['user', 'agent'];

/**
 * Pure request validator: whitelists `roomId`, `text` and `role`; everything else is dropped.
 * @param {unknown} body
 * @returns {{ ok: true, value: { roomId: string, text: string, role: 'user' | 'agent' } } | { ok: false, error: string }}
 */
export function validateChatMessage(body) {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    return { ok: false, error: 'Body must be a JSON object' };
  }
  const { roomId, text, role = 'user' } = body;
  if (!ROOM_IDS.includes(roomId)) {
    return { ok: false, error: 'Unknown room' };
  }
  const trimmed = typeof text === 'string' ? text.trim() : '';
  if (trimmed.length < 1 || trimmed.length > MAX_TEXT) {
    return { ok: false, error: `Text must be 1-${MAX_TEXT} characters` };
  }
  if (!ROLES.includes(role)) {
    return { ok: false, error: 'Unknown role' };
  }
  return { ok: true, value: { roomId, text: trimmed, role } };
}
