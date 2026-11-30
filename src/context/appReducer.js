/** Independent source-of-truth values only; everything else is derived during render. */
export const initialState = {
  theme: 'dark',
  activeTab: 'reels',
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
    default:
      throw new Error(`Unknown action: ${action.type}`);
  }
}
