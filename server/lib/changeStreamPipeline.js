import { ROOM_IDS } from './rooms.js';

/**
 * Scoped change stream: one server-side stream that only sees message inserts in the allowed rooms
 * (no per-client streams, no updates or deletes, no unknown rooms).
 */
export const CHANGE_STREAM_PIPELINE = Object.freeze([
  { $match: { operationType: 'insert', 'fullDocument.roomId': { $in: [...ROOM_IDS] } } },
]);
