import { describe, expect, it } from 'vitest';
import { appReducer, initialState } from './appReducer.js';
import { SAMPLE_EVIDENCE } from '../lib/sampleEvidence.js';

describe('initialState', () => {
  it('starts in dark theme on the reels tab, page 1 of 6 items, no filter', () => {
    expect(initialState).toEqual({
      theme: 'dark',
      activeTab: 'reels',
      evidenceList: SAMPLE_EVIDENCE,
      filterTag: '',
      currentPage: 1,
      pageSize: 6,
    });
  });
});

describe('SAMPLE_EVIDENCE', () => {
  it('has 10 clips with unique _id values', () => {
    expect(SAMPLE_EVIDENCE).toHaveLength(10);
    expect(new Set(SAMPLE_EVIDENCE.map((clip) => clip._id)).size).toBe(10);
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
    expect(next).toEqual({ ...initialState, activeTab: 'chat' });
    expect(state.activeTab).toBe('reels');
  });

  it('SET_FILTER sets filterTag and resets currentPage to 1', () => {
    const state = Object.freeze({ ...initialState, currentPage: 2 });
    const next = appReducer(state, { type: 'SET_FILTER', payload: 'Himass' });
    expect(next).toEqual({ ...initialState, filterTag: 'Himass', currentPage: 1 });
    expect(state).toEqual({ ...initialState, currentPage: 2 });
  });

  it('SET_PAGE sets currentPage and keeps the filter', () => {
    const state = Object.freeze({ ...initialState, filterTag: 'TanVuu' });
    const next = appReducer(state, { type: 'SET_PAGE', payload: 2 });
    expect(next).toEqual({ ...initialState, filterTag: 'TanVuu', currentPage: 2 });
    expect(state.currentPage).toBe(1);
  });

  it('throws on an unknown action', () => {
    expect(() => appReducer(initialState, { type: 'NOPE' })).toThrow('Unknown action: NOPE');
  });
});
