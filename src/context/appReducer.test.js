import { describe, expect, it } from 'vitest';
import { appReducer, initialState } from './appReducer.js';

const message = (_id) => ({ _id, text: `text ${_id}`, senderName: 'Sample User', createdAt: '2026-01-01T00:00:00.000Z' });
const reel = (_id, endorsements = 0) => ({ _id, title: `Reel ${_id}`, tag: 'Himass', stage: 'Group Stage', endorsements });

describe('initialState', () => {
  it('starts in dark theme with an empty list (loaded from the API), page 1 of 6, no filters', () => {
    expect(initialState).toEqual({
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
    });
  });
});

describe('appReducer HW2 appeal draft', () => {
  const draft = { reelId: 'r1', reelTitle: 'Reel r1', text: 'Draft text', verifiedData: { fps: 60 }, stagedAt: '2026-01-01T00:00:00.000Z' };

  it('STAGE_APPEAL stores the approved draft', () => {
    const state = Object.freeze({ ...initialState });
    const next = appReducer(state, { type: 'STAGE_APPEAL', payload: draft });
    expect(next.appealDraft).toBe(draft);
    expect(state.appealDraft).toBeNull();
  });

  it('STAGE_APPEAL replaces an older draft', () => {
    const state = Object.freeze({ ...initialState, appealDraft: { ...draft, reelId: 'old' } });
    expect(appReducer(state, { type: 'STAGE_APPEAL', payload: draft }).appealDraft.reelId).toBe('r1');
  });

  it('DISCARD_APPEAL clears the draft', () => {
    const state = Object.freeze({ ...initialState, appealDraft: draft });
    expect(appReducer(state, { type: 'DISCARD_APPEAL' }).appealDraft).toBeNull();
  });
});

describe('appReducer HW1 actions', () => {
  it('SET_EVIDENCE replaces the list and resets the page', () => {
    const state = Object.freeze({ ...initialState, currentPage: 3 });
    const list = [reel('a'), reel('b')];
    const next = appReducer(state, { type: 'SET_EVIDENCE', payload: list });
    expect(next.evidenceList).toBe(list);
    expect(next.currentPage).toBe(1);
    expect(state.evidenceList).toEqual([]);
  });

  it('SET_STAGE_FILTER sets filterStage and resets the page', () => {
    const state = Object.freeze({ ...initialState, currentPage: 2 });
    const next = appReducer(state, { type: 'SET_STAGE_FILTER', payload: 'Grand Final' });
    expect(next).toEqual({ ...initialState, filterStage: 'Grand Final', currentPage: 1 });
  });

  it('REEL_ENDORSED takes the count from the server response', () => {
    const list = Object.freeze([reel('a', 2), reel('b', 5)]);
    const state = Object.freeze({ ...initialState, evidenceList: list });
    const next = appReducer(state, { type: 'REEL_ENDORSED', payload: { _id: 'b', endorsements: 9 } });
    expect(next.evidenceList).toEqual([reel('a', 2), reel('b', 9)]);
    expect(next.evidenceList[0]).toBe(list[0]);
    expect(list[1].endorsements).toBe(5);
  });

  it('REEL_ENDORSED for an unknown id returns the same state', () => {
    const state = Object.freeze({ ...initialState, evidenceList: [reel('a')] });
    expect(appReducer(state, { type: 'REEL_ENDORSED', payload: { _id: 'zzz', endorsements: 1 } })).toBe(state);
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
