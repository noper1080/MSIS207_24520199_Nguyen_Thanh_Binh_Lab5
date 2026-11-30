import { ROOM_IDS } from './rooms.js';

const MAX_TEXT = 500;

/**
 * Pure request validator: whitelists `roomId` and `text`; everything else is dropped.
 * @param {unknown} body
 * @returns {{ ok: true, value: { roomId: string, text: string } } | { ok: false, error: string }}
 */
export function validateChatMessage(body) {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    return { ok: false, error: 'Body must be a JSON object' };
  }
  const { roomId, text } = body;
  if (!ROOM_IDS.includes(roomId)) {
    return { ok: false, error: 'Unknown room' };
  }
  const trimmed = typeof text === 'string' ? text.trim() : '';
  if (trimmed.length < 1 || trimmed.length > MAX_TEXT) {
    return { ok: false, error: `Text must be 1-${MAX_TEXT} characters` };
  }
  return { ok: true, value: { roomId, text: trimmed } };
}
