/** Independent source-of-truth values only; everything else is derived during render. */
export const initialState = {
  theme: 'dark',
  activeTab: 'reels',
  evidenceList: [],
  filterTag: '',
  filterStage: '',
  currentPage: 1,
  pageSize: 6,
  activeRoom: 'appeal-hub',
  messages: [],
  appealDraft: null,
};

/**
 * Pure reducer: no side effects, never mutates `state`, throws on unknown actions.
 * @param {typeof initialState} state
 * @param {{ type: string, payload?: unknown }} action
 * @returns {typeof initialState}
 */
export function appReducer(state, action) {
  switch (action.type) {
    case 'TOGGLE_THEME':
      return { ...state, theme: state.theme === 'dark' ? 'light' : 'dark' };
    case 'SET_TAB':
      return { ...state, activeTab: action.payload };
    case 'SET_FILTER':
      return { ...state, filterTag: action.payload, currentPage: 1 };
    case 'SET_PAGE':
      return { ...state, currentPage: action.payload };
    case 'SET_EVIDENCE':
      return { ...state, evidenceList: action.payload, currentPage: 1 };
    case 'SET_STAGE_FILTER':
      return { ...state, filterStage: action.payload, currentPage: 1 };
    case 'REEL_ENDORSED': {
      // The count always comes from the server response, never from a local +1.
      const { _id, endorsements } = action.payload;
      if (!state.evidenceList.some((reel) => reel._id === _id)) return state;
      return {
        ...state,
        evidenceList: state.evidenceList.map((reel) => (reel._id === _id ? { ...reel, endorsements } : reel)),
      };
    }
    case 'SET_ROOM':
      return { ...state, activeRoom: action.payload, messages: [] };
    case 'APPEND_MESSAGE':
      // Pusher may redeliver an event: the same _id is never shown twice.
      if (state.messages.some((message) => message._id === action.payload._id)) return state;
      return { ...state, messages: [...state.messages, action.payload] };
    case 'STAGE_APPEAL':
      // Only reached after the human approved the exact draft in the consent dialog.
      return { ...state, appealDraft: action.payload };
    case 'DISCARD_APPEAL':
      return { ...state, appealDraft: null };
    default:
      throw new Error(`Unknown action: ${action.type}`);
  }
}
