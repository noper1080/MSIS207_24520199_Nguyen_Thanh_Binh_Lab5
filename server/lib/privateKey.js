/**
 * Normalizes FIREBASE_PRIVATE_KEY from any env source:
 * `node --env-file` strips the surrounding quotes, but hosting dashboards may keep them,
 * and the PEM is stored on one line with escaped `\n`.
 * @param {string} raw
 */
export function normalizePrivateKey(raw) {
  // Only unwrap when the whole (trimmed) value is quoted; otherwise keep it byte for byte.
  const quoted = /^(['"])([\s\S]*)\1$/.exec(raw.trim());
  return (quoted ? quoted[2] : raw).replace(/\\n/g, '\n');
}
