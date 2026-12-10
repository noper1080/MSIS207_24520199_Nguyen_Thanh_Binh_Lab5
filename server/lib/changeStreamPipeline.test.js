import { describe, expect, it } from 'vitest';
import { CHANGE_STREAM_PIPELINE } from './changeStreamPipeline.js';
import { ROOM_IDS } from './rooms.js';

describe('CHANGE_STREAM_PIPELINE', () => {
  it('is one $match stage scoped to inserts in the allowed rooms', () => {
    expect(CHANGE_STREAM_PIPELINE).toEqual([
      { $match: { operationType: 'insert', 'fullDocument.roomId': { $in: ['appeal-hub', 'tactical-room'] } } },
    ]);
  });

  it('follows the room allow-list', () => {
    expect(CHANGE_STREAM_PIPELINE[0].$match['fullDocument.roomId'].$in).toEqual([...ROOM_IDS]);
  });
});
