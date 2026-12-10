import { useEffect, useLayoutEffect, useRef } from 'react';
import { createCompareBanTimelineTool } from '../agent/tools/compareBanTimeline.js';
import { createQueryEvidenceTelemetryTool } from '../agent/tools/queryEvidenceTelemetry.js';
import { createSearchEvidenceClipsTool } from '../agent/tools/searchEvidenceClips.js';
import { registerTools } from '../agent/webmcp.js';
import { useAppState } from '../context/AppProvider.jsx';

/** Registers the read-only evidence tools once; they always read the latest `evidenceList`. */
export function useEvidenceMcp() {
  const { evidenceList } = useAppState();
  const evidenceRef = useRef(evidenceList);

  // Keep the getter current without re-registering the tools on every state change.
  useLayoutEffect(() => {
    evidenceRef.current = evidenceList;
  }, [evidenceList]);

  // Sync with the external WebMCP registry; cleanup leaves zero ghost tools (also under StrictMode).
  useEffect(() => {
    const getEvidenceList = () => evidenceRef.current;
    return registerTools([
      createSearchEvidenceClipsTool(getEvidenceList),
      createQueryEvidenceTelemetryTool(getEvidenceList),
      createCompareBanTimelineTool(getEvidenceList),
    ]);
  }, []);
}
