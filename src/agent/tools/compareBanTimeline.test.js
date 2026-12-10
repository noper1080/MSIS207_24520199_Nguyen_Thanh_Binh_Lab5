import { describe, expect, it } from 'vitest';
import { compareTimeline, createCompareBanTimelineTool } from './compareBanTimeline.js';

const reel = (overrides) => ({ _id: 'r1', title: 'Reel 1', videoUrl: '/videos/reel-01.mp4', fps: 60, syncOffsetMs: 0, ...overrides });

describe('compareTimeline', () => {
  it('is CONSISTENT when the offset-adjusted handcam time is within one frame', () => {
    const result = compareTimeline(reel({ syncOffsetMs: 20 }), { serverEventMs: 125030, handcamEventMs: 125000 });
    expect(result).toEqual({
      reelId: 'r1',
      serverEventMs: 125030,
      handcamEventMs: 125000,
      syncOffsetMs: 20,
      adjustedHandcamMs: 125020,
      deltaMs: 10,
      toleranceMs: 16.7,
      verdict: 'CONSISTENT',
      sample: true,
    });
  });

  it('is MISMATCH when the gap is larger than one frame', () => {
    const result = compareTimeline(reel({}), { serverEventMs: 125200, handcamEventMs: 125000 });
    expect(result.deltaMs).toBe(200);
    expect(result.verdict).toBe('MISMATCH');
  });

  it('uses a wider tolerance for a lower frame rate', () => {
    const result = compareTimeline(reel({ fps: 50 }), { serverEventMs: 125019, handcamEventMs: 125000 });
    expect(result.toleranceMs).toBe(20);
    expect(result.verdict).toBe('CONSISTENT');
  });

  it('reports NO_SAMPLE_LOG when the clip has no ban-log entry', () => {
    expect(compareTimeline(reel({}), undefined)).toEqual({ reelId: 'r1', verdict: 'NO_SAMPLE_LOG', sample: true });
  });
});

describe('compareBanTimeline tool', () => {
  const log = [{ videoUrl: '/videos/reel-01.mp4', serverEventMs: 1000, handcamEventMs: 1000, source: 'SAMPLE' }];

  it('is read-only', () => {
    const tool = createCompareBanTimelineTool(() => [reel({})], log);
    expect(tool.name).toBe('compareBanTimeline');
    expect(tool.annotations).toEqual({ readOnlyHint: true });
  });

  it('matches the ban-log entry by clip and compares it', async () => {
    const tool = createCompareBanTimelineTool(() => [reel({})], log);
    expect((await tool.execute({ reelId: 'r1' })).verdict).toBe('CONSISTENT');
  });

  it('throws on an unknown reel', async () => {
    const tool = createCompareBanTimelineTool(() => [reel({})], log);
    await expect(tool.execute({ reelId: 'zzz' })).rejects.toThrow(/Unknown reelId/);
  });
});
