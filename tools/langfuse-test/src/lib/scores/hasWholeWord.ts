/** True when `word` appears in `text` as a whole word, ignoring case. */
export function hasWholeWord(text: string, word: string): boolean {
  return new RegExp(`(?<![\\p{L}\\p{N}_])${RegExp.escape(word)}(?![\\p{L}\\p{N}_])`, "iu").test(text);
}
