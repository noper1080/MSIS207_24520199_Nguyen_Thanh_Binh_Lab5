import { describe, expect, it } from 'vitest';
import { fpsBadge } from './fpsBadge.js';

describe('fpsBadge', () => {
  it.each([
    [60, 'NOMINAL'],
    [59.4, 'NOMINAL'],
    [59.39, 'MARGINAL'],
    [55, 'MARGINAL'],
    [54.99, 'DESYNC'],
    [0, 'DESYNC'],
  ])('%s fps -> %s', (fps, badge) => {
    expect(fpsBadge(fps)).toBe(badge);
  });

  it('treats a missing or invalid fps as DESYNC', () => {
    expect(fpsBadge(undefined)).toBe('DESYNC');
    expect(fpsBadge(Number.NaN)).toBe('DESYNC');
  });
});
