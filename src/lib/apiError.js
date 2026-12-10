/**
 * User-facing text for a failed API call. A 401 means the Firebase session is no longer accepted,
 * so the user is asked to sign in again instead of seeing a raw "Unauthorized".
 * @param {Error & { status?: number }} err
 * @param {string} action what the user tried, e.g. "send the message"
 */
export function apiErrorMessage(err, action) {
  if (err.status === 401) return `Your session expired: sign in again to ${action}.`;
  if (typeof err.status === 'number') return `Could not ${action}: ${err.message}`;
  return `Could not ${action}: the server is not reachable. Try again in a moment.`;
}
