// A score is one piece (CK-191): "2–0" or "12-19" never breaks after its dash, however narrow its place; the browser
// allows a line break there. In words the dash is followed by a word joiner (U+2060: no width, never seen); a text that
// comes from elsewhere is split by SCORE and its scores are drawn unbreakable (tooltip.tsx).

const WORD_JOINER = '⁠';

/** "2–0", with `dash` between, in one piece. */
export const dashScore = (a: number, b: number, dash: '–' | '-' = '–') => `${a}${dash}${WORD_JOINER}${b}`;

/** The scores and records in a text, for `split`: the odd pieces are the scores. */
export const SCORE = /(\d+[–-]⁠?\d+)/;
