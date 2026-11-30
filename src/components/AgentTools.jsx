import { useEvidenceMcp } from '../hooks/useEvidenceMcp.js';

/** Render-less host for the WebMCP tool hooks, so App itself consumes no context. */
export function AgentTools() {
  useEvidenceMcp();
  return null;
}
