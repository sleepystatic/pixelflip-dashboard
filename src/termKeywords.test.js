import {
  MAX_TERM_INCLUDES,
  KEYWORD_KINDS,
  normalizeKeyword,
  addTermKeyword,
  removeTermKeyword,
} from './termKeywords';

const term = (over = {}) => ({ max: 60, min: null, exclusions: [], includes: [], interval: 10, ...over });

describe('normalizeKeyword', () => {
  test('trims and lowercases', () => {
    expect(normalizeKeyword('  Blue  ')).toBe('blue');
  });
  test('blank and missing become empty', () => {
    expect(normalizeKeyword('   ')).toBe('');
    expect(normalizeKeyword(null)).toBe('');
    expect(normalizeKeyword(undefined)).toBe('');
  });
});

describe('addTermKeyword', () => {
  test('both kinds are supported', () => {
    expect(KEYWORD_KINDS).toEqual(['includes', 'exclusions']);
  });

  test('adds an include word, normalised', () => {
    const { term: t, error } = addTermKeyword(term(), 'includes', '  SP ');
    expect(error).toBeNull();
    expect(t.includes).toEqual(['sp']);
  });

  test('adds an exclude word, normalised', () => {
    const { term: t, error } = addTermKeyword(term(), 'exclusions', 'Broken');
    expect(error).toBeNull();
    expect(t.exclusions).toEqual(['broken']);
  });

  test('keeps the rest of the term untouched', () => {
    const before = term({ exclusions: ['broken'] });
    const { term: t } = addTermKeyword(before, 'includes', 'sp');
    expect(t).toEqual({ ...before, includes: ['sp'] });
    expect(before.includes).toEqual([]); // not mutated
  });

  test('a blank word changes nothing (same object back)', () => {
    const before = term();
    const res = addTermKeyword(before, 'includes', '   ');
    expect(res.term).toBe(before);
    expect(res.error).toBeNull();
  });

  test('a duplicate changes nothing, ignoring case', () => {
    const before = term({ includes: ['Blue'] });
    const res = addTermKeyword(before, 'includes', 'blue');
    expect(res.term).toBe(before);
    expect(res.error).toBeNull();
  });

  test('an include that is already an exclude word is refused', () => {
    const before = term({ exclusions: ['broken'] });
    const res = addTermKeyword(before, 'includes', 'Broken');
    expect(res.term).toBe(before);
    expect(res.error).toMatch(/already an exclude word/);
  });

  test('an exclude word that is already an include word is refused', () => {
    const before = term({ includes: ['sp'] });
    const res = addTermKeyword(before, 'exclusions', 'SP');
    expect(res.term).toBe(before);
    expect(res.error).toMatch(/already an include word/);
  });

  test(`include words stop at the server cap (${MAX_TERM_INCLUDES})`, () => {
    const full = term({ includes: Array.from({ length: MAX_TERM_INCLUDES }, (_, i) => `w${i}`) });
    const res = addTermKeyword(full, 'includes', 'one more');
    expect(res.term).toBe(full);
    expect(res.error).toMatch(String(MAX_TERM_INCLUDES));
  });

  test('exclude words have no client-side cap (the server has none)', () => {
    const many = term({ exclusions: Array.from({ length: MAX_TERM_INCLUDES }, (_, i) => `w${i}`) });
    const res = addTermKeyword(many, 'exclusions', 'one more');
    expect(res.error).toBeNull();
    expect(res.term.exclusions).toHaveLength(MAX_TERM_INCLUDES + 1);
  });

  test('a term saved before includes existed (no key) still works', () => {
    const legacy = { max: 60, min: null, exclusions: ['broken'], interval: 10 };
    const { term: t, error } = addTermKeyword(legacy, 'includes', 'sp');
    expect(error).toBeNull();
    expect(t.includes).toEqual(['sp']);
  });

  test('a missing term config does not throw', () => {
    const { term: t, error } = addTermKeyword(undefined, 'includes', 'sp');
    expect(error).toBeNull();
    expect(t.includes).toEqual(['sp']);
  });
});

describe('removeTermKeyword', () => {
  test('removes only that word from only that list', () => {
    const before = term({ includes: ['sp', 'gba'], exclusions: ['sp case'] });
    const t = removeTermKeyword(before, 'includes', 'sp');
    expect(t.includes).toEqual(['gba']);
    expect(t.exclusions).toEqual(['sp case']);
  });

  test('a missing list becomes empty, not undefined', () => {
    expect(removeTermKeyword({ max: 1 }, 'includes', 'x').includes).toEqual([]);
  });
});
