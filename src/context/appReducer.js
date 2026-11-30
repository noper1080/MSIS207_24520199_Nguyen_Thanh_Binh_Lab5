import { SAMPLE_EVIDENCE } from '../lib/sampleEvidence.js';

/** Independent source-of-truth values only; everything else is derived during render. */
export const initialState = {
  theme: 'dark',
  activeTab: 'reels',
  evidenceList: SAMPLE_EVIDENCE,
  filterTag: '',
  currentPage: 1,
  pageSize: 6,
  activeRoom: 'appeal-hub',
  messages: [],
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
    case 'SET_ROOM':
      return { ...state, activeRoom: action.payload, messages: [] };
    case 'APPEND_MESSAGE':
      // Pusher may redeliver an event: the same _id is never shown twice.
      if (state.messages.some((message) => message._id === action.payload._id)) return state;
      return { ...state, messages: [...state.messages, action.payload] };
    default:
      throw new Error(`Unknown action: ${action.type}`);
  }
}
