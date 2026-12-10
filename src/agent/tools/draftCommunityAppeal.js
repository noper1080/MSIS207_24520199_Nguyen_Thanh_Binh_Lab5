import { fpsBadge } from '../../lib/fpsBadge.js';
import { SAMPLE_BAN_LOG } from '../sampleBanLog.js';
import { compareTimeline } from './compareBanTimeline.js';
import { validateReelIdInput } from './queryEvidenceTelemetry.js';

const TOP_LEVEL_KEYS = ['reelId', 'verifiedData'];
const VERDICTS = ['CONSISTENT', 'MISMATCH', 'NO_SAMPLE_LOG'];
const MAX_NOTE = 300;

/** Numeric verifiedData fields: [key, min, max]. */
const NUMBER_FIELDS = [
  ['fps', 0, 240],
  ['verticalRecoilDeg', 0, 90],
  ['syncOffsetMs', -10000, 10000],
];
const VERIFIED_KEYS = [...NUMBER_FIELDS.map(([key]) => key), 'timelineVerdict', 'note'];

const isPlainObject = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);
const isNumberIn = (value, min, max) => typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;

/**
 * Strict manual validation (JSON Schema shape, no Zod): unknown keys are rejected and every number must
 * match the reel actually loaded in the app, so an agent cannot stage invented evidence.
 * @param {unknown} input
 * @param {ReadonlyArray<object>} reels
 * @param {ReadonlyArray<object>} banLog
 */
export function validateAppealInput(input, reels, banLog = SAMPLE_BAN_LOG) {
  if (!isPlainObject(input)) return { ok: false, error: 'Input must be an object' };
  const unknownTop = Object.keys(input).find((key) => !TOP_LEVEL_KEYS.includes(key));
  if (unknownTop) return { ok: false, error: `Unknown field "${unknownTop}"` };

  const reelResult = validateReelIdInput(input, reels);
  if (!reelResult.ok) return reelResult;
  const { reel } = reelResult.value;

  const data = input.verifiedData;
  if (!isPlainObject(data)) return { ok: false, error: 'verifiedData must be an object' };
  const unknownData = Object.keys(data).find((key) => !VERIFIED_KEYS.includes(key));
  if (unknownData) return { ok: false, error: `Unknown verifiedData field "${unknownData}"` };

  for (const [key, min, max] of NUMBER_FIELDS) {
    if (!isNumberIn(data[key], min, max)) return { ok: false, error: `verifiedData.${key} must be a number from ${min} to ${max}` };
  }
  if (!VERDICTS.includes(data.timelineVerdict)) {
    return { ok: false, error: `verifiedData.timelineVerdict must be one of ${VERDICTS.join(', ')}` };
  }
  let note;
  if (data.note !== undefined) {
    note = typeof data.note === 'string' ? data.note.trim() : '';
    if (note.length < 1 || note.length > MAX_NOTE) return { ok: false, error: `verifiedData.note must be 1-${MAX_NOTE} characters` };
  }

  // "Verified" means it matches what the app itself measured.
  const expectedVerdict = compareTimeline(reel, banLog.find((entry) => entry.videoUrl === reel.videoUrl)).verdict;
  const matches =
    data.fps === reel.fps &&
    data.verticalRecoilDeg === reel.verticalRecoilDeg &&
    data.syncOffsetMs === reel.syncOffsetMs &&
    data.timelineVerdict === expectedVerdict;
  if (!matches) {
    return { ok: false, error: 'verifiedData does not match the reel telemetry: call queryEvidenceTelemetry and compareBanTimeline first' };
  }

  const verifiedData = {
    fps: data.fps,
    verticalRecoilDeg: data.verticalRecoilDeg,
    syncOffsetMs: data.syncOffsetMs,
    timelineVerdict: data.timelineVerdict,
    ...(note ? { note } : {}),
  };
  return { ok: true, value: { reel, verifiedData } };
}

/**
 * Fixed template: only validated numbers and enums are interpolated; the agent's note is quoted, never interpreted.
 * @param {{ title: string, stage: string, tag: string }} reel
 * @param {{ fps: number, verticalRecoilDeg: number, syncOffsetMs: number, timelineVerdict: string, note?: string }} data
 */
export function buildAppealText(reel, data) {
  return [
    'COMMUNITY APPEAL DRAFT (SAMPLE DATA)',
    `Reel: ${reel.title} (${reel.stage}, player tag ${reel.tag})`,
    `Telemetry: ${data.fps} fps (${fpsBadge(data.fps)}), vertical recoil ${data.verticalRecoilDeg}°, sync offset ${data.syncOffsetMs} ms`,
    `Ban timeline check: ${data.timelineVerdict}`,
    ...(data.note ? [`Agent note (unverified, quoted): "${data.note}"`] : []),
    'Prepared by an AI agent and approved by the signed-in user. Sample data only: not a statement about any real person.',
  ].join('\n');
}

/**
 * Mutating WebMCP tool: validate -> human consent with the exact draft -> stage in app state. No network.
 * @param {{
 *   getEvidenceList: () => ReadonlyArray<object>,
 *   requestConsent: (request: { reason: string, details: Array<[string, string]> }, client?: object) => Promise<boolean>,
 *   dispatch: (action: { type: string, payload: object }) => void,
 *   banLog?: ReadonlyArray<object>,
 *   now?: () => string,
 * }} deps
 */
export function createDraftCommunityAppealTool({
  getEvidenceList,
  requestConsent,
  dispatch,
  banLog = SAMPLE_BAN_LOG,
  now = () => new Date().toISOString(),
}) {
  return {
    name: 'draftCommunityAppeal',
    description:
      'Stage a community appeal draft for one reel in the page (nothing is sent). verifiedData must equal the values returned by queryEvidenceTelemetry and compareBanTimeline. Always asks the human for approval.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        reelId: { type: 'string', minLength: 1, maxLength: 64 },
        verifiedData: {
          type: 'object',
          additionalProperties: false,
          properties: {
            fps: { type: 'number', minimum: 0, maximum: 240 },
            verticalRecoilDeg: { type: 'number', minimum: 0, maximum: 90 },
            syncOffsetMs: { type: 'number', minimum: -10000, maximum: 10000 },
            timelineVerdict: { type: 'string', enum: VERDICTS },
            note: { type: 'string', minLength: 1, maxLength: MAX_NOTE, description: 'Optional plain-text note, quoted verbatim.' },
          },
          required: ['fps', 'verticalRecoilDeg', 'syncOffsetMs', 'timelineVerdict'],
        },
      },
      required: ['reelId', 'verifiedData'],
    },
    annotations: { readOnlyHint: false },
    async execute(input, client) {
      const result = validateAppealInput(input, getEvidenceList(), banLog);
      if (!result.ok) throw new Error(`Invalid input: ${result.error}`);
      const { reel, verifiedData } = result.value;
      const text = buildAppealText(reel, verifiedData);

      // Human-in-the-loop gate: nothing is staged without an explicit Allow.
      const approved = await requestConsent(
        {
          reason: `Stage a community appeal draft for "${reel.title}" (nothing is sent)`,
          details: [
            ['Reel', reel.title],
            ['Draft', text],
          ],
        },
        client,
      );
      if (!approved) throw new Error('Action canceled by user');

      dispatch({
        type: 'STAGE_APPEAL',
        payload: { reelId: reel._id, reelTitle: reel.title, text, verifiedData, stagedAt: now() },
      });
      return { staged: true, reelId: reel._id };
    },
  };
}
