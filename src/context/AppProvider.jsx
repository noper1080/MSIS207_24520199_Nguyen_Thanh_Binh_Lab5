import { createContext, useContext, useEffect, useReducer } from 'react';
import { appReducer, initialState } from './appReducer.js';

export const AppStateContext = createContext(null);
export const AppDispatchContext = createContext(null);

/**
 * Split providers: state consumers re-render on data updates,
 * dispatch-only consumers never do (`dispatch` is stable).
 * @param {{ children: import('react').ReactNode }} props
 */
export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(appReducer, initialState);

  // Sync the external DOM attribute; CSS tokens react to [data-theme].
  useEffect(() => {
    document.documentElement.dataset.theme = state.theme;
  }, [state.theme]);

  return (
    <AppStateContext value={state}>
      <AppDispatchContext value={dispatch}>{children}</AppDispatchContext>
    </AppStateContext>
  );
}

/** Reads the whole app state; use only in leaf components. */
export function useAppState() {
  const state = useContext(AppStateContext);
  if (state === null) throw new Error('useAppState must be used within AppProvider');
  return state;
}

/** Reads only `dispatch`; never re-renders on state changes. */
export function useAppDispatch() {
  const dispatch = useContext(AppDispatchContext);
  if (dispatch === null) throw new Error('useAppDispatch must be used within AppProvider');
  return dispatch;
}
