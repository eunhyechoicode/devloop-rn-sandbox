const SENTENCE_END = /[.!?]+(?:\s+|$)/;

/** Sentences in `text`: parts ended by `.`, `!` or `?`; a last part without an end still counts. */
export function countSentences(text: string): number {
  return text.split(SENTENCE_END).filter((part) => part.trim() !== "").length;
}
