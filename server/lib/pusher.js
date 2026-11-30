import Pusher from 'pusher';

let pusher = null;

/** Lazy singleton so `requireEnv` runs before any credential is read. */
export function getPusher() {
  pusher ??= new Pusher({
    appId: process.env.PUSHER_APP_ID,
    key: process.env.PUSHER_KEY,
    secret: process.env.PUSHER_SECRET,
    cluster: process.env.PUSHER_CLUSTER,
    useTLS: true,
  });
  return pusher;
}
