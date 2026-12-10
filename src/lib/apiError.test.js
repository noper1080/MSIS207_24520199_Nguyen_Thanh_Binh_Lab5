import { describe, expect, it } from 'vitest';
import { apiErrorMessage } from './apiError.js';

const httpError = (status, message) => Object.assign(new Error(message), { status });

describe('apiErrorMessage', () => {
  it('turns a 401 into a sign-in-again message', () => {
    expect(apiErrorMessage(httpError(401, 'Unauthorized'), 'send the message')).toBe(
      'Your session expired: sign in again to send the message.',
    );
  });

  it('keeps the server reason for other HTTP errors', () => {
    expect(apiErrorMessage(httpError(400, 'Unknown room'), 'send the message')).toBe('Could not send the message: Unknown room');
  });

  it('explains a network failure without leaking internals', () => {
    expect(apiErrorMessage(new TypeError('Failed to fetch'), 'endorse')).toBe(
      'Could not endorse: the server is not reachable. Try again in a moment.',
    );
  });
});
