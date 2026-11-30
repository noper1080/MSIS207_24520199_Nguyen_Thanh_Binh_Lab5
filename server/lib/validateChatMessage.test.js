import { describe, expect, it } from 'vitest';
import { validateChatMessage } from './validateChatMessage.js';

describe('validateChatMessage', () => {
  it('accepts an allowed room and trims the text', () => {
    expect(validateChatMessage({ roomId: 'appeal-hub', text: '  hello  ' })).toEqual({
      ok: true,
      value: { roomId: 'appeal-hub', text: 'hello', role: 'user' },
    });
  });

  it('accepts role "agent" for agent-initiated messages', () => {
    expect(validateChatMessage({ roomId: 'appeal-hub', text: 'hi', role: 'agent' })).toEqual({
      ok: true,
      value: { roomId: 'appeal-hub', text: 'hi', role: 'agent' },
    });
  });

  it('rejects an unknown role', () => {
    expect(validateChatMessage({ roomId: 'appeal-hub', text: 'hi', role: 'admin' })).toEqual({ ok: false, error: 'Unknown role' });
  });

  it('drops fields that are not whitelisted', () => {
    const result = validateChatMessage({
      roomId: 'tactical-room',
      text: 'hi',
      senderUid: 'forged',
      senderName: 'forged',
      _id: 'forged',
    });
    expect(result).toEqual({ ok: true, value: { roomId: 'tactical-room', text: 'hi', role: 'user' } });
  });

  it.each([null, undefined, 'text', 42, []])('rejects a non-object body (%s)', (body) => {
    expect(validateChatMessage(body)).toEqual({ ok: false, error: 'Body must be a JSON object' });
  });

  it('rejects a room outside the allow-list', () => {
    expect(validateChatMessage({ roomId: 'secret-room', text: 'hi' })).toEqual({ ok: false, error: 'Unknown room' });
  });

  it('rejects empty or whitespace-only text', () => {
    expect(validateChatMessage({ roomId: 'appeal-hub', text: '   ' })).toEqual({
      ok: false,
      error: 'Text must be 1-500 characters',
    });
  });

  it('rejects text longer than 500 characters after trim', () => {
    expect(validateChatMessage({ roomId: 'appeal-hub', text: 'a'.repeat(501) }).ok).toBe(false);
    expect(validateChatMessage({ roomId: 'appeal-hub', text: ` ${'a'.repeat(500)} ` }).ok).toBe(true);
  });

  it('rejects non-string text', () => {
    expect(validateChatMessage({ roomId: 'appeal-hub', text: 123 })).toEqual({
      ok: false,
      error: 'Text must be 1-500 characters',
    });
  });
});
