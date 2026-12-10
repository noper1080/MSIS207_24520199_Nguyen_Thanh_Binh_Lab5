import Pusher from 'pusher-js';

/**
 * Reference-counted holder for ONE pusher-js client. `release()` defers `disconnect()` by one tick:
 * a room switch (cleanup + new effect in the same commit) or a StrictMode remount re-acquires before
 * the tick and cancels it, so the WebSocket stays open. The last real release disconnects.
 * @template T
 * @param {() => T & { disconnect: () => void }} createClient
 * @param {(fn: () => void) => unknown} [schedule]
 * @param {(handle: unknown) => void} [cancel]
 */
export function createPusherPool(createClient, schedule = (fn) => setTimeout(fn, 0), cancel = clearTimeout) {
  let client = null;
  let users = 0;
  let pending = null;

  return {
    acquire() {
      if (pending !== null) {
        cancel(pending);
        pending = null;
      }
      users += 1;
      client ??= createClient();
      return client;
    },
    release() {
      if (users === 0) return;
      users -= 1;
      if (users > 0 || pending !== null) return;
      pending = schedule(() => {
        pending = null;
        if (users === 0 && client) {
          client.disconnect();
          client = null;
        }
      });
    },
  };
}

const pool = createPusherPool(
  () => new Pusher(import.meta.env.VITE_PUSHER_KEY, { cluster: import.meta.env.VITE_PUSHER_CLUSTER }),
);

/** The shared client; pair every call with `releasePusher()` in the effect cleanup. */
export const acquirePusher = pool.acquire;
export const releasePusher = pool.release;
