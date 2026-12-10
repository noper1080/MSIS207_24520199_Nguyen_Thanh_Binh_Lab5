import { SAMPLE_BAN_LOG } from '../sampleBanLog.js';
import { REEL_ID_SCHEMA, validateReelIdInput } from './queryEvidenceTelemetry.js';

const round1 = (value) => Math.round(value * 10) / 10;

/**
 * Pure comparison of a (sample) server ban-log time with the handcam proof.
 * The handcam clock is shifted by the reel's sync offset; the gap must stay within one frame.
 * @param {{ _id: string, fps: number, syncOffsetMs: number }} reel
 * @param {{ serverEventMs: number, handcamEventMs: number } | undefined} entry
 */
export function compareTimeline(reel, entry) {
  if (!entry) return { reelId: reel._id, verdict: 'NO_SAMPLE_LOG', sample: true };

  const adjustedHandcamMs = entry.handcamEventMs + reel.syncOffsetMs;
  const deltaMs = entry.serverEventMs - adjustedHandcamMs;
  const toleranceMs = round1(1000 / reel.fps);
  return {
    reelId: reel._id,
    serverEventMs: entry.serverEventMs,
    handcamEventMs: entry.handcamEventMs,
    syncOffsetMs: reel.syncOffsetMs,
    adjustedHandcamMs,
    deltaMs,
    toleranceMs,
    verdict: Math.abs(deltaMs) <= toleranceMs ? 'CONSISTENT' : 'MISMATCH',
    sample: true,
  };
}

/**
 * Read-only WebMCP tool.
 * @param {() => ReadonlyArray<object>} getEvidenceList latest `evidenceList` on every call
 * @param {ReadonlyArray<{ videoUrl: string, serverEventMs: number, handcamEventMs: number }>} [banLog]
 */
export function createCompareBanTimelineTool(getEvidenceList, banLog = SAMPLE_BAN_LOG) {
  return {
    name: 'compareBanTimeline',
    description:
      'Compare the sample server ban-log timestamp of one reel with its 60fps handcam proof (sync offset applied, one-frame tolerance). Sample data, read-only.',
    inputSchema: REEL_ID_SCHEMA,
    annotations: { readOnlyHint: true },
    async execute(input) {
      const result = validateReelIdInput(input, getEvidenceList());
      if (!result.ok) throw new Error(`Invalid input: ${result.error}`);
      const { reel } = result.value;
      return compareTimeline(reel, banLog.find((entry) => entry.videoUrl === reel.videoUrl));
    },
  };
}
