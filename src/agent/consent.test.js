import { afterEach, describe, expect, it, vi } from 'vitest';
import { answerConsent, getPendingConsent, requestConsent, subscribeConsent } from './consent.js';

const REQUEST = { reason: 'Post a message', details: [['Message', 'hi']] };

let unsubscribe = () => {};
afterEach(() => {
  answerConsent(false);
  unsubscribe();
});

/** Simulates a mounted ConsentDialog. */
function mountDialog() {
  const listener = vi.fn();
  unsubscribe = subscribeConsent(listener);
  return listener;
}

describe('requestConsent', () => {
  it('denies by default when no dialog is mounted', async () => {
    expect(await requestConsent(REQUEST)).toBe(false);
  });

  it('shows the pending request and resolves true on Allow', async () => {
    const listener = mountDialog();
    const answer = requestConsent(REQUEST);
    expect(getPendingConsent()).toEqual(REQUEST);
    expect(listener).toHaveBeenCalled();
    answerConsent(true);
    expect(await answer).toBe(true);
    expect(getPendingConsent()).toBeNull();
  });

  it('resolves false on Deny / Escape', async () => {
    mountDialog();
    const answer = requestConsent(REQUEST);
    answerConsent(false);
    expect(await answer).toBe(false);
  });

  it('denies the previous request when a new one arrives', async () => {
    mountDialog();
    const first = requestConsent(REQUEST);
    const second = requestConsent({ reason: 'Second', details: [] });
    expect(await first).toBe(false);
    expect(getPendingConsent().reason).toBe('Second');
    answerConsent(true);
    expect(await second).toBe(true);
  });

  it('runs the dialog inside client.requestUserInteraction when the runtime provides it', async () => {
    mountDialog();
    const client = { requestUserInteraction: vi.fn((callback) => callback()) };
    const answer = requestConsent(REQUEST, client);
    expect(client.requestUserInteraction).toHaveBeenCalledOnce();
    answerConsent(true);
    expect(await answer).toBe(true);
  });
});
