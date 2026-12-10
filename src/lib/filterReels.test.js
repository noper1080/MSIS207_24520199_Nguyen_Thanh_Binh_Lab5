import { describe, expect, it } from 'vitest';
import { filterReels, uniqueValues } from './filterReels.js';

const LIST = [
  { _id: '1', tag: 'Himass', stage: 'Group Stage' },
  { _id: '2', tag: 'TanVuu', stage: 'Grand Final' },
  { _id: '3', tag: 'Himass', stage: 'Grand Final' },
];

describe('filterReels', () => {
  it('returns the whole list when no filter is set', () => {
    expect(filterReels(LIST, { tag: '', stage: '' })).toEqual(LIST);
  });

  it('filters by player tag', () => {
    expect(filterReels(LIST, { tag: 'Himass', stage: '' }).map((r) => r._id)).toEqual(['1', '3']);
  });

  it('filters by stage', () => {
    expect(filterReels(LIST, { tag: '', stage: 'Grand Final' }).map((r) => r._id)).toEqual(['2', '3']);
  });

  it('combines both filters', () => {
    expect(filterReels(LIST, { tag: 'Himass', stage: 'Grand Final' }).map((r) => r._id)).toEqual(['3']);
  });
});

describe('uniqueValues', () => {
  it('returns distinct values in first-seen order, skipping empty ones', () => {
    expect(uniqueValues([...LIST, { _id: '4', tag: '' }], 'tag')).toEqual(['Himass', 'TanVuu']);
    expect(uniqueValues(LIST, 'stage')).toEqual(['Group Stage', 'Grand Final']);
  });
});
