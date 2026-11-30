import { useEffect } from 'react';
import { requestConsent } from '../agent/consent.js';
import { createSendSupportMessageTool } from '../agent/tools/sendSupportMessage.js';
import { registerTools } from '../agent/webmcp.js';
import { postChatMessage } from '../lib/api.js';
import { auth } from '../lib/firebase.js';

/** Fresh Firebase ID token per call; never stored. */
async function getIdToken() {
  if (!auth.currentUser) throw new Error('Sign in with Google before the agent can post');
  return auth.currentUser.getIdToken();
}

/** Registers the consent-gated chat tool once; cleanup leaves zero ghost tools. */
export function useWebMcpChatTools() {
  useEffect(
    () =>
      registerTools([
        createSendSupportMessageTool({ requestConsent, getIdToken, postMessage: postChatMessage }),
      ]),
    [],
  );
}
