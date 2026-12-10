import { fpsBadge } from '../../lib/fpsBadge.js';

const MAX_ID = 64;

/** JSON Schema shared by every tool that targets one reel. */
export const REEL_ID_SCHEMA = {
  type: 'object',
  properties: {
    reelId: { type: 'string', minLength: 1, maxLength: MAX_ID, description: 'Reel _id (use searchEvidenceClips to find ids).' },
  },
  required: ['reelId'],
};

/**
 * Tool input is untrusted: `reelId` must be a short string naming a loaded reel.
 * @param {unknown} input
 * @param {ReadonlyArray<{ _id: string }>} reels
 */
export function validateReelIdInput(input, reels) {
  const reelId = typeof input?.reelId === 'string' ? input.reelId.trim() : '';
  if (reelId.length < 1 || reelId.length > MAX_ID) {
    return { ok: false, error: `reelId must be a string of 1-${MAX_ID} characters` };
  }
  const reel = reels.find((item) => item._id === reelId);
  if (!reel) {
    return { ok: false, error: 'Unknown reelId: use searchEvidenceClips to list valid ids' };
  }
  return { ok: true, value: { reel } };
}

/**
 * Pure telemetry summary for one reel (sample data).
 * @param {{ _id: string, title: string, fps: number, verticalRecoilDeg: number, syncOffsetMs: number }} reel
 */
export function summarizeTelemetry(reel) {
  const fpsStatus = fpsBadge(reel.fps);
  return {
    reelId: reel._id,
    title: reel.title,
    fps: reel.fps,
    fpsStatus,
    stable: fpsStatus === 'NOMINAL',
    desync: fpsStatus === 'DESYNC',
    verticalRecoilDeg: reel.verticalRecoilDeg,
    syncOffsetMs: reel.syncOffsetMs,
    sample: true,
  };
}

/**
 * Read-only WebMCP tool over client state.
 * @param {() => ReadonlyArray<object>} getEvidenceList latest `evidenceList` on every call
 */
export function createQueryEvidenceTelemetryTool(getEvidenceList) {
  return {
    name: 'queryEvidenceTelemetry',
    description:
      'Inspect one reel: fps stability (NOMINAL >= 59.4, MARGINAL >= 55, else DESYNC), vertical recoil angle and audio-video sync offset (sample data, read-only).',
    inputSchema: REEL_ID_SCHEMA,
    annotations: { readOnlyHint: true },
    async execute(input) {
      const result = validateReelIdInput(input, getEvidenceList());
      if (!result.ok) throw new Error(`Invalid input: ${result.error}`);
      return summarizeTelemetry(result.value.reel);
    },
  };
}
