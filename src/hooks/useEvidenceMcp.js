import { useEffect, useLayoutEffect, useRef } from 'react';
import { requestConsent } from '../agent/consent.js';
import { createCompareBanTimelineTool } from '../agent/tools/compareBanTimeline.js';
import { createDraftCommunityAppealTool } from '../agent/tools/draftCommunityAppeal.js';
import { createQueryEvidenceTelemetryTool } from '../agent/tools/queryEvidenceTelemetry.js';
import { createSearchEvidenceClipsTool } from '../agent/tools/searchEvidenceClips.js';
import { registerTools } from '../agent/webmcp.js';
import { useAppDispatch, useAppState } from '../context/AppProvider.jsx';

/** Registers the evidence tools once; they always read the latest `evidenceList`. */
export function useEvidenceMcp() {
  const { evidenceList } = useAppState();
  const dispatch = useAppDispatch();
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
      // Mutating: consent-gated, stages a draft in app state only.
      createDraftCommunityAppealTool({ getEvidenceList, requestConsent, dispatch }),
    ]);
  }, [dispatch]);
}
