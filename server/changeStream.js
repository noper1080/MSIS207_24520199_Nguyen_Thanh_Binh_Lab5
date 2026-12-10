import { CHANGE_STREAM_PIPELINE } from './lib/changeStreamPipeline.js';
import { getPusher } from './lib/pusher.js';
import { Message } from './models/Message.js';

const REOPEN_DELAY_MS = 5000;

let stream = null;
let reopenTimer = null;

/** Opens the single scoped change stream (inserts in allowed rooms) and fans each insert out to Pusher. */
export function startChangeStream() {
  stream = Message.watch([...CHANGE_STREAM_PIPELINE]);

  stream.on('change', async ({ fullDocument: doc }) => {
    try {
      await getPusher().trigger(`room-${doc.roomId}`, 'chat-message', {
        _id: doc._id.toString(),
        text: doc.text,
        senderName: doc.senderName,
        createdAt: doc.createdAt,
      });
    } catch (err) {
      // A failed trigger must never crash the process.
      console.error(`Pusher trigger failed: ${err.message}`);
    }
  });

  stream.on('error', (err) => scheduleReopen(`error: ${err.message}`));
  stream.on('close', () => scheduleReopen('closed'));
}

/** One timer at a time: a close fired by our own close() call is ignored. */
function scheduleReopen(reason) {
  if (reopenTimer) return;
  console.error(`Change stream ${reason}; reopening in ${REOPEN_DELAY_MS / 1000}s`);
  reopenTimer = setTimeout(() => {
    reopenTimer = null;
    startChangeStream();
  }, REOPEN_DELAY_MS);

  const current = stream;
  stream = null;
  current?.close().catch(() => {});
}
