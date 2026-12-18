import { verbStem } from "./verbStem.js";

/** A word is a run of letters, digits or _, the same boundary hasWholeWord uses. */
const WORD = /[\p{L}\p{N}_]+/gu;

/** Whether a form of a word was found, and which form, as written in the text. */
export type WordMatch = { found: true; form: string } | { found: false };

/** The first whole word of `text` that is a regular form of `word` (same verb stem), ignoring case. */
export function findWordForm(text: string, word: string): WordMatch {
  if (!word.trim()) return { found: false };
  const stem = verbStem(word);
  const form = text.match(WORD)?.find((candidate) => verbStem(candidate) === stem);
  return form === undefined ? { found: false } : { found: true, form };
}
