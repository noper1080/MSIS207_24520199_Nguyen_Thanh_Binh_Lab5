import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { voterHash } from './voterHash.js';

describe('voterHash', () => {
  it('is the sha256 hex digest of ip + uid', () => {
    const expected = createHash('sha256').update('127.0.0.1user-1').digest('hex');
    expect(voterHash('127.0.0.1', 'user-1')).toBe(expected);
    expect(voterHash('127.0.0.1', 'user-1')).toMatch(/^[0-9a-f]{64}$/);
  });

  it('is deterministic for the same voter', () => {
    expect(voterHash('::1', 'abc')).toBe(voterHash('::1', 'abc'));
  });

  it('differs for another user or another ip', () => {
    expect(voterHash('::1', 'abc')).not.toBe(voterHash('::1', 'abd'));
    expect(voterHash('::1', 'abc')).not.toBe(voterHash('::2', 'abc'));
  });
});
