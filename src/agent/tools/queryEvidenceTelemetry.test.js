import { describe, expect, it } from 'vitest';
import { createQueryEvidenceTelemetryTool, summarizeTelemetry, validateReelIdInput } from './queryEvidenceTelemetry.js';

const REELS = [
  { _id: 'r1', title: 'Reel 1', fps: 60, verticalRecoilDeg: 1.2, syncOffsetMs: 0, tag: 'Himass', stage: 'Group Stage' },
  { _id: 'r2', title: 'Reel 2', fps: 54.2, verticalRecoilDeg: 2.3, syncOffsetMs: 41, tag: 'TanVuu', stage: 'Semifinal' },
];

describe('validateReelIdInput', () => {
  it('returns the matching reel for a known id (trimmed)', () => {
    expect(validateReelIdInput({ reelId: ' r2 ' }, REELS)).toEqual({ ok: true, value: { reel: REELS[1] } });
  });

  it.each([undefined, {}, { reelId: 7 }, { reelId: '' }, { reelId: 'x'.repeat(65) }])('rejects malformed input %j', (input) => {
    expect(validateReelIdInput(input, REELS)).toEqual({ ok: false, error: 'reelId must be a string of 1-64 characters' });
  });

  it('rejects an id that is not in the loaded reels', () => {
    expect(validateReelIdInput({ reelId: 'nope' }, REELS).ok).toBe(false);
    expect(validateReelIdInput({ reelId: 'nope' }, REELS).error).toMatch(/Unknown reelId/);
  });
});

describe('summarizeTelemetry', () => {
  it('reports a stable 60fps reel', () => {
    expect(summarizeTelemetry(REELS[0])).toEqual({
      reelId: 'r1',
      title: 'Reel 1',
      fps: 60,
      fpsStatus: 'NOMINAL',
      stable: true,
      desync: false,
      verticalRecoilDeg: 1.2,
      syncOffsetMs: 0,
      sample: true,
    });
  });

  it('flags a desynced reel', () => {
    const summary = summarizeTelemetry(REELS[1]);
    expect(summary.fpsStatus).toBe('DESYNC');
    expect(summary.stable).toBe(false);
    expect(summary.desync).toBe(true);
  });
});

describe('queryEvidenceTelemetry tool', () => {
  it('is read-only with a reelId JSON Schema', () => {
    const tool = createQueryEvidenceTelemetryTool(() => REELS);
    expect(tool.name).toBe('queryEvidenceTelemetry');
    expect(tool.annotations).toEqual({ readOnlyHint: true });
    expect(tool.inputSchema.required).toEqual(['reelId']);
  });

  it('reads the latest list and summarizes one reel', async () => {
    const tool = createQueryEvidenceTelemetryTool(() => REELS);
    expect((await tool.execute({ reelId: 'r1' })).fpsStatus).toBe('NOMINAL');
  });

  it('throws on invalid input', async () => {
    const tool = createQueryEvidenceTelemetryTool(() => REELS);
    await expect(tool.execute({ reelId: 'nope' })).rejects.toThrow(/Invalid input/);
  });
});
