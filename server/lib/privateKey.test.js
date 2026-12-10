import { describe, expect, it } from 'vitest';
import { normalizePrivateKey } from './privateKey.js';

const PEM = '-----BEGIN PRIVATE KEY-----\nABC\nDEF\n-----END PRIVATE KEY-----\n';
const ESCAPED = '-----BEGIN PRIVATE KEY-----\\nABC\\nDEF\\n-----END PRIVATE KEY-----\\n';

describe('normalizePrivateKey', () => {
  it('turns escaped \\n into real newlines (node --env-file strips the quotes)', () => {
    expect(normalizePrivateKey(ESCAPED)).toBe(PEM);
  });

  it('strips surrounding double quotes kept by a hosting dashboard', () => {
    expect(normalizePrivateKey(`"${ESCAPED}"`)).toBe(PEM);
  });

  it('strips surrounding single quotes and outer whitespace', () => {
    expect(normalizePrivateKey(`  '${ESCAPED}'  `)).toBe(PEM);
  });

  it('keeps a key that already has real newlines', () => {
    expect(normalizePrivateKey(PEM)).toBe(PEM);
  });
});
