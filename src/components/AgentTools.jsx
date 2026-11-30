import { useEvidenceMcp } from '../hooks/useEvidenceMcp.js';
import { useWebMcpChatTools } from '../hooks/useWebMcpChatTools.js';

/** Render-less host for the WebMCP tool hooks, so App itself consumes no context. */
export function AgentTools() {
  useEvidenceMcp();
  useWebMcpChatTools();
  return null;
}
