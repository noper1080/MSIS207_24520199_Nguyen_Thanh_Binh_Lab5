/**
 * Frame-rate status for the 60fps target: NOMINAL within 1% (>= 59.4), MARGINAL >= 55 (jitter zone),
 * otherwise DESYNC (audio-video sync no longer trusted).
 * @param {number} fps
 * @returns {'NOMINAL' | 'MARGINAL' | 'DESYNC'}
 */
export function fpsBadge(fps) {
  if (fps >= 59.4) return 'NOMINAL';
  if (fps >= 55) return 'MARGINAL';
  return 'DESYNC';
}
