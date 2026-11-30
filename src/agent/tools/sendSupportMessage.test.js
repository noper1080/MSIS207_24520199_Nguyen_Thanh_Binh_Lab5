import { describe, expect, it, vi } from 'vitest';
import { createSendSupportMessageTool, validateSupportMessageInput } from './sendSupportMessage.js';

function setup({ approve = true } = {}) {
  const deps = {
    requestConsent: vi.fn(async () => approve),
    getIdToken: vi.fn(async () => 'token-123'),
    postMessage: vi.fn(async () => ({ _id: 'm1' })),
  };
  return { deps, tool: createSendSupportMessageTool(deps) };
}

describe('validateSupportMessageInput', () => {
  it('accepts an allowed room and trims the message', () => {
    expect(validateSupportMessageInput({ roomId: 'appeal-hub', message: ' hi ' })).toEqual({
      ok: true,
      value: { roomId: 'appeal-hub', message: 'hi' },
    });
  });

  it.each([
    undefined,
    { roomId: 'unknown', message: 'hi' },
    { roomId: 'appeal-hub', message: '' },
    { roomId: 'appeal-hub', message: 'x'.repeat(501) },
    { roomId: 'appeal-hub', message: 5 },
  ])('rejects %j', (input) => {
    expect(validateSupportMessageInput(input).ok).toBe(false);
  });
});

describe('sendSupportMessage tool', () => {
  it('is a mutating tool with a JSON Schema input', () => {
    const { tool } = setup();
    expect(tool.name).toBe('sendSupportMessage');
    expect(tool.annotations.readOnlyHint).toBe(false);
    expect(tool.inputSchema.required).toEqual(['roomId', 'message']);
  });

  it('asks for consent with the exact payload, then posts as role agent', async () => {
    const { deps, tool } = setup();
    const client = {};
    const result = await tool.execute({ roomId: 'appeal-hub', message: 'Please review clip 3' }, client);
    expect(deps.requestConsent).toHaveBeenCalledWith(
      {
        reason: 'Post a message to the public chat room "appeal-hub"',
        details: [
          ['Room', 'appeal-hub'],
          ['Message', 'Please review clip 3'],
        ],
      },
      client,
    );
    expect(deps.postMessage).toHaveBeenCalledWith(
      { roomId: 'appeal-hub', text: 'Please review clip 3', role: 'agent' },
      'token-123',
    );
    expect(result).toEqual({ posted: true, roomId: 'appeal-hub', messageId: 'm1' });
  });

  it('throws and touches nothing when the user denies', async () => {
    const { deps, tool } = setup({ approve: false });
    await expect(tool.execute({ roomId: 'appeal-hub', message: 'hi' })).rejects.toThrow('Action canceled by user');
    expect(deps.getIdToken).not.toHaveBeenCalled();
    expect(deps.postMessage).not.toHaveBeenCalled();
  });

  it('validates before asking for consent', async () => {
    const { deps, tool } = setup();
    await expect(tool.execute({ roomId: 'evil-room', message: 'hi' })).rejects.toThrow(/Invalid input/);
    expect(deps.requestConsent).not.toHaveBeenCalled();
  });
});
