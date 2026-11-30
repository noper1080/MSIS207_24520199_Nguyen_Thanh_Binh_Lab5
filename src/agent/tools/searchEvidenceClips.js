const MAX_PLAYER = 40;

/**
 * Tool input is untrusted: validate it against the schema by hand.
 * @param {unknown} input
 * @returns {{ ok: true, value: { player: string } } | { ok: false, error: string }}
 */
export function validateSearchInput(input) {
  const player = typeof input?.player === 'string' ? input.player.trim() : '';
  if (player.length < 1 || player.length > MAX_PLAYER) {
    return { ok: false, error: `player must be a string of 1-${MAX_PLAYER} characters` };
  }
  return { ok: true, value: { player } };
}

/**
 * Pure search over client state: case-insensitive player tag match, public fields only.
 * @param {ReadonlyArray<{ _id: string, title: string, tag: string }>} list
 * @param {string} player
 */
export function searchClips(list, player) {
  const wanted = player.toLowerCase();
  return list
    .filter((clip) => clip.tag.toLowerCase() === wanted)
    .map(({ _id, title, tag }) => ({ _id, title, tag }));
}

/**
 * Read-only WebMCP tool. `getEvidenceList` returns the latest client state on every call.
 * @param {() => ReadonlyArray<{ _id: string, title: string, tag: string }>} getEvidenceList
 */
export function createSearchEvidenceClipsTool(getEvidenceList) {
  return {
    name: 'searchEvidenceClips',
    description: 'Query FPS telemetry and handcam evidence clips by player tag (sample data, read-only).',
    inputSchema: {
      type: 'object',
      properties: { player: { type: 'string', description: 'Player tag, e.g. "Himass" or "TanVuu".' } },
      required: ['player'],
    },
    annotations: { readOnlyHint: true },
    async execute(input) {
      const result = validateSearchInput(input);
      if (!result.ok) throw new Error(`Invalid input: ${result.error}`);
      const clips = searchClips(getEvidenceList(), result.value.player);
      return { player: result.value.player, count: clips.length, clips };
    },
  };
}
