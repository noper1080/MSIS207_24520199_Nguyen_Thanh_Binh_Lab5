import { describe, expect, it } from 'vitest';
import { appReducer, initialState } from './appReducer.js';

describe('initialState', () => {
  it('starts in dark theme on the reels tab', () => {
    expect(initialState).toEqual({ theme: 'dark', activeTab: 'reels' });
  });
});

describe('appReducer', () => {
  it('TOGGLE_THEME flips dark -> light -> dark', () => {
    const state = Object.freeze({ ...initialState });
    const light = appReducer(state, { type: 'TOGGLE_THEME' });
    expect(light.theme).toBe('light');
    expect(appReducer(Object.freeze(light), { type: 'TOGGLE_THEME' }).theme).toBe('dark');
  });

  it('TOGGLE_THEME returns a new object and keeps the other fields', () => {
    const state = Object.freeze({ ...initialState });
    const next = appReducer(state, { type: 'TOGGLE_THEME' });
    expect(next).not.toBe(state);
    expect(next.activeTab).toBe(state.activeTab);
    expect(state.theme).toBe('dark');
  });

  it('SET_TAB sets activeTab from the payload', () => {
    const state = Object.freeze({ ...initialState });
    const next = appReducer(state, { type: 'SET_TAB', payload: 'chat' });
    expect(next).toEqual({ theme: 'dark', activeTab: 'chat' });
    expect(state.activeTab).toBe('reels');
  });

  it('throws on an unknown action', () => {
    expect(() => appReducer(initialState, { type: 'NOPE' })).toThrow('Unknown action: NOPE');
  });
});
