/**
 * SAMPLE DATA: fictional anti-cheat ban-log events, keyed by clip.
 * Times are match-clock milliseconds (no calendar dates); nothing here describes a real person or event.
 * `serverEventMs`: when the sample server log flagged the action; `handcamEventMs`: the same action in the handcam clip.
 * Reels 07 and 08 intentionally have no entry.
 * @type {ReadonlyArray<{ videoUrl: string, serverEventMs: number, handcamEventMs: number, source: 'SAMPLE' }>}
 */
export const SAMPLE_BAN_LOG = Object.freeze([
  { videoUrl: '/videos/reel-01.mp4', serverEventMs: 125004, handcamEventMs: 125000, source: 'SAMPLE' },
  { videoUrl: '/videos/reel-02.mp4', serverEventMs: 311012, handcamEventMs: 311000, source: 'SAMPLE' },
  { videoUrl: '/videos/reel-03.mp4', serverEventMs: 402150, handcamEventMs: 402000, source: 'SAMPLE' },
  { videoUrl: '/videos/reel-04.mp4', serverEventMs: 98010, handcamEventMs: 98000, source: 'SAMPLE' },
  { videoUrl: '/videos/reel-05.mp4', serverEventMs: 640300, handcamEventMs: 640000, source: 'SAMPLE' },
  { videoUrl: '/videos/reel-06.mp4', serverEventMs: 215014, handcamEventMs: 215000, source: 'SAMPLE' },
]);
