import { ROOM_IDS } from '../../lib/rooms.js';

const MAX_MESSAGE = 500;

/**
 * Tool input is untrusted: validate it by hand before asking for consent.
 * @param {unknown} input
 * @returns {{ ok: true, value: { roomId: string, message: string } } | { ok: false, error: string }}
 */
export function validateSupportMessageInput(input) {
  if (!ROOM_IDS.includes(input?.roomId)) {
    return { ok: false, error: `roomId must be one of ${ROOM_IDS.join(', ')}` };
  }
  const message = typeof input.message === 'string' ? input.message.trim() : '';
  if (message.length < 1 || message.length > MAX_MESSAGE) {
    return { ok: false, error: `message must be a string of 1-${MAX_MESSAGE} characters` };
  }
  return { ok: true, value: { roomId: input.roomId, message } };
}

/**
 * Mutating WebMCP tool: validate -> human consent -> POST /api/chat as role "agent".
 * Dependencies are injected so the gate can be tested without a browser.
 * @param {{
 *   requestConsent: (request: { reason: string, details: Array<[string, string]> }, client?: object) => Promise<boolean>,
 *   getIdToken: () => Promise<string>,
 *   postMessage: (body: { roomId: string, text: string, role: 'agent' }, token: string) => Promise<{ _id: string }>,
 * }} deps
 */
export function createSendSupportMessageTool({ requestConsent, getIdToken, postMessage }) {
  return {
    name: 'sendSupportMessage',
    description:
      'Post a support message to a public chat room as the signed-in user (role "agent"). Always asks the human for approval first.',
    inputSchema: {
      type: 'object',
      properties: {
        roomId: { type: 'string', enum: [...ROOM_IDS], description: 'Chat room id.' },
        message: { type: 'string', minLength: 1, maxLength: MAX_MESSAGE, description: 'Message text (plain text).' },
      },
      required: ['roomId', 'message'],
    },
    annotations: { readOnlyHint: false },
    async execute(input, client) {
      const result = validateSupportMessageInput(input);
      if (!result.ok) throw new Error(`Invalid input: ${result.error}`);
      const { roomId, message } = result.value;

      // Human-in-the-loop gate: nothing below runs without an explicit Allow.
      const approved = await requestConsent(
        {
          reason: `Post a message to the public chat room "${roomId}"`,
          details: [
            ['Room', roomId],
            ['Message', message],
          ],
        },
        client,
      );
      if (!approved) throw new Error('Action canceled by user');

      const token = await getIdToken();
      const created = await postMessage({ roomId, text: message, role: 'agent' }, token);
      return { posted: true, roomId, messageId: created._id };
    },
  };
}
