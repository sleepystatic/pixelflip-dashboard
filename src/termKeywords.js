/**
 * Per-term include and exclude words (migration 014).
 *
 * Include words: a listing must mention AT LEAST ONE of them, as a whole word,
 * ignoring case ("blue" does not match "Bluetooth"). No include words means no
 * filter. Exclude words are substrings and always win over include words. Both
 * belong to one search term, never to the account.
 *
 * The matching itself lives in scraper_multi_user.py (_include_matches,
 * is_excluded), pinned by tests/smoke_includes.py; app.py loads and saves both
 * lists with the term. The backend has supported include words since
 * migration 014; only the dashboard input was missing (added 2026-12-01).
 *
 * Kept out of App.js for the same reasons as termIntervals.js: the cap below is
 * a copy of a server value, so the sync point should be obvious, and pure
 * functions can be tested without rendering anything.
 */

// Keep in sync with MAX_TERM_INCLUDES in app.py (env-overridable, default 20).
// The server silently drops anything past the cap, so the UI says so instead.
export const MAX_TERM_INCLUDES = 20;

export const KEYWORD_KINDS = ['includes', 'exclusions'];

/** How a word is stored: trimmed and lowercased (matching ignores case). */
export const normalizeKeyword = (raw) => (raw == null ? '' : String(raw)).trim().toLowerCase();

const has = (list, word) => (list || []).some((w) => normalizeKeyword(w) === word);

/**
 * Add `raw` to one term's `kind` list ('includes' or 'exclusions').
 *
 * Returns { term, error }. `term` is the updated term object, or the SAME
 * object when nothing changed (blank or duplicate word), so callers can skip
 * a state update. `error` is a message for the user, or null.
 */
export function addTermKeyword(termCfg, kind, raw) {
  const t = termCfg || {};
  const word = normalizeKeyword(raw);
  const list = t[kind] || [];
  if (!word || has(list, word)) return { term: t, error: null };

  // The same word on both lists can only ever filter everything out:
  // exclusions win, so every listing with it is skipped, and every listing
  // without it fails the include.
  if (kind === 'includes' && has(t.exclusions, word)) {
    return { term: t, error: `"${word}" is already an exclude word for this term, and exclude words always win.` };
  }
  if (kind === 'exclusions' && has(t.includes, word)) {
    return { term: t, error: `"${word}" is already an include word for this term. Remove it there first.` };
  }
  if (kind === 'includes' && list.length >= MAX_TERM_INCLUDES) {
    return { term: t, error: `Up to ${MAX_TERM_INCLUDES} include words per search term.` };
  }
  return { term: { ...t, [kind]: [...list, word] }, error: null };
}

/** Remove `word` from one term's `kind` list. */
export function removeTermKeyword(termCfg, kind, word) {
  const t = termCfg || {};
  return { ...t, [kind]: (t[kind] || []).filter((w) => w !== word) };
}
