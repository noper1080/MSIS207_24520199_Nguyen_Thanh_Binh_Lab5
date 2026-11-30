/**
 * Human-in-the-loop consent gate. A tiny external store connects agent tools
 * to the mounted <ConsentDialog>; with no dialog mounted every request is denied.
 */

/** @typedef {{ reason: string, details: Array<[string, string]> }} ConsentRequest */

let pending = null; // { request, resolve }
const listeners = new Set();

function emit() {
  for (const listener of listeners) listener();
}

/** Used by ConsentDialog through useSyncExternalStore. */
export function subscribeConsent(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** @returns {ConsentRequest | null} */
export function getPendingConsent() {
  return pending?.request ?? null;
}

/** Allow -> true; Deny, Escape or close -> false. Extra calls are ignored. */
export function answerConsent(approved) {
  if (!pending) return;
  const { resolve } = pending;
  pending = null;
  emit();
  resolve(approved === true);
}

/** @param {ConsentRequest} request */
function openConsentDialog(request) {
  if (listeners.size === 0) return Promise.resolve(false);
  // One request at a time: a newer request denies the older one.
  pending?.resolve(false);
  return new Promise((resolve) => {
    pending = { request, resolve };
    emit();
  });
}

/**
 * Every mutating tool awaits this before any network request or state change.
 * When the WebMCP runtime passes `client.requestUserInteraction`, the dialog runs inside it.
 * @param {ConsentRequest} request
 * @param {{ requestUserInteraction?: (callback: () => Promise<boolean>) => Promise<unknown> }} [client]
 * @returns {Promise<boolean>}
 */
export async function requestConsent(request, client) {
  const ask = () => openConsentDialog(request);
  if (typeof client?.requestUserInteraction === 'function') {
    return (await client.requestUserInteraction(ask)) === true;
  }
  return ask();
}
