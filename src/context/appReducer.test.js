import { describe, expect, it } from 'vitest';
import { appReducer, initialState } from './appReducer.js';
import { SAMPLE_EVIDENCE } from '../lib/sampleEvidence.js';

const message = (_id) => ({ _id, text: `text ${_id}`, senderName: 'Sample User', createdAt: '2026-01-01T00:00:00.000Z' });

describe('initialState', () => {
  it('starts in dark theme on the reels tab, page 1 of 6 items, no filter', () => {
    expect(initialState).toEqual({
      theme: 'dark',
      activeTab: 'reels',
      evidenceList: SAMPLE_EVIDENCE,
      filterTag: '',
      currentPage: 1,
      pageSize: 6,
      activeRoom: 'appeal-hub',
      messages: [],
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

  it('SET_ROOM sets activeRoom and clears messages', () => {
    const state = Object.freeze({ ...initialState, messages: Object.freeze([message('m1')]) });
    const next = appReducer(state, { type: 'SET_ROOM', payload: 'tactical-room' });
    expect(next).toEqual({ ...initialState, activeRoom: 'tactical-room', messages: [] });
    expect(state.messages).toHaveLength(1);
  });

  it('APPEND_MESSAGE appends a new message and returns a new array', () => {
    const messages = Object.freeze([message('m1')]);
    const state = Object.freeze({ ...initialState, messages });
    const next = appReducer(state, { type: 'APPEND_MESSAGE', payload: message('m2') });
    expect(next.messages).toEqual([message('m1'), message('m2')]);
    expect(next.messages).not.toBe(messages);
    expect(state.messages).toHaveLength(1);
  });

  it('APPEND_MESSAGE ignores a duplicate _id and returns the same state', () => {
    const state = Object.freeze({ ...initialState, messages: Object.freeze([message('m1')]) });
    const next = appReducer(state, { type: 'APPEND_MESSAGE', payload: { ...message('m1'), text: 'again' } });
    expect(next).toBe(state);
  });

  it('throws on an unknown action', () => {
    expect(() => appReducer(initialState, { type: 'NOPE' })).toThrow('Unknown action: NOPE');
  });
});
