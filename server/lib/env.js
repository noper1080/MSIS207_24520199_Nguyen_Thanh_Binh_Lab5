/**
 * Fail fast at boot: throws one error naming every missing variable (never their values).
 * @param {string[]} keys
 */
export function requireEnv(keys) {
  const missing = keys.filter((key) => !process.env[key]);
  if (missing.length > 0) {
    throw new Error(`Missing environment variables: ${missing.join(', ')}`);
  }
}
