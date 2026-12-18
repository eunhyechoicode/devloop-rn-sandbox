const REGEX_SPECIAL = /[.*+?^${}()|[\]\\]/g;

/** True when `word` appears in `text` as a whole word, ignoring case. */
export function hasWholeWord(text: string, word: string): boolean {
  const escaped = word.replace(REGEX_SPECIAL, "\\$&");
  return new RegExp(`(?<![\\p{L}\\p{N}_])${escaped}(?![\\p{L}\\p{N}_])`, "iu").test(text);
}
