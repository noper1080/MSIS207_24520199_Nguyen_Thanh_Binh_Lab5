import { useEffect, useLayoutEffect, useRef } from 'react';
import { createSearchEvidenceClipsTool } from '../agent/tools/searchEvidenceClips.js';
import { registerTools } from '../agent/webmcp.js';
import { useAppState } from '../context/AppProvider.jsx';

/** Registers the read-only evidence tool once; it always reads the latest `evidenceList`. */
export function useEvidenceMcp() {
  const { evidenceList } = useAppState();
  const evidenceRef = useRef(evidenceList);

  // Keep the getter current without re-registering the tool on every state change.
  useLayoutEffect(() => {
    evidenceRef.current = evidenceList;
  }, [evidenceList]);

  // Sync with the external WebMCP registry; cleanup leaves zero ghost tools (also under StrictMode).
  useEffect(() => registerTools([createSearchEvidenceClipsTool(() => evidenceRef.current)]), []);
}
