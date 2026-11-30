import { describe, expect, it } from 'vitest';
import { createSearchEvidenceClipsTool, searchClips, validateSearchInput } from './searchEvidenceClips.js';

const LIST = [
  { _id: 'c1', title: 'Clip 1', tag: 'Himass' },
  { _id: 'c2', title: 'Clip 2', tag: 'TanVuu' },
  { _id: 'c3', title: 'Clip 3', tag: 'Himass' },
];

describe('validateSearchInput', () => {
  it('accepts a player name and trims it', () => {
    expect(validateSearchInput({ player: '  Himass ' })).toEqual({ ok: true, value: { player: 'Himass' } });
  });

  it.each([undefined, null, {}, { player: 3 }, { player: '   ' }, { player: 'x'.repeat(41) }])('rejects %j', (input) => {
    expect(validateSearchInput(input).ok).toBe(false);
  });
});

describe('searchClips', () => {
  it('matches the player tag case-insensitively and returns only public fields', () => {
    const withExtra = [...LIST, { _id: 'c4', title: 'Clip 4', tag: 'himass', secret: 'x' }];
    expect(searchClips(withExtra, 'HIMASS')).toEqual([
      { _id: 'c1', title: 'Clip 1', tag: 'Himass' },
      { _id: 'c3', title: 'Clip 3', tag: 'Himass' },
      { _id: 'c4', title: 'Clip 4', tag: 'himass' },
    ]);
  });

  it('returns an empty array for an unknown player', () => {
    expect(searchClips(LIST, 'Nobody')).toEqual([]);
  });
});

describe('createSearchEvidenceClipsTool', () => {
  it('describes a read-only tool with a JSON Schema input', () => {
    const tool = createSearchEvidenceClipsTool(() => LIST);
    expect(tool.name).toBe('searchEvidenceClips');
    expect(tool.annotations).toEqual({ readOnlyHint: true });
    expect(tool.inputSchema).toEqual({
      type: 'object',
      properties: { player: { type: 'string', description: expect.any(String) } },
      required: ['player'],
    });
  });

  it('reads the latest list through the getter on every call', async () => {
    let list = LIST.slice(0, 1);
    const tool = createSearchEvidenceClipsTool(() => list);
    expect(await tool.execute({ player: 'Himass' })).toEqual({ player: 'Himass', count: 1, clips: [LIST[0]] });
    list = LIST;
    expect((await tool.execute({ player: 'Himass' })).count).toBe(2);
  });

  it('throws on invalid input', async () => {
    const tool = createSearchEvidenceClipsTool(() => LIST);
    await expect(tool.execute({ player: '' })).rejects.toThrow(/player/);
  });
});
