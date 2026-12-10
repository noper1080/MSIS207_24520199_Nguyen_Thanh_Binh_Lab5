/**
 * Pure, zero-effect filtering by player tag and tournament stage ('' = no filter).
 * @template {{ tag: string, stage: string }} T
 * @param {ReadonlyArray<T>} list
 * @param {{ tag: string, stage: string }} filters
 * @returns {T[]}
 */
export function filterReels(list, { tag, stage }) {
  return list.filter((reel) => (!tag || reel.tag === tag) && (!stage || reel.stage === stage));
}

/**
 * Distinct non-empty values of one field, in first-seen order (drives the filter buttons).
 * @param {ReadonlyArray<Record<string, unknown>>} list
 * @param {string} key
 * @returns {string[]}
 */
export function uniqueValues(list, key) {
  return [...new Set(list.map((item) => item[key]).filter(Boolean))];
}
