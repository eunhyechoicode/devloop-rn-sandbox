/** Endings of regular English verb forms, longest first: stopping, stopped, stops. */
const VERB_ENDINGS = ["ing", "ed", "s"];
/** A stem must keep at least this many letters, so "sing" or "red" are not cut down to one letter. */
const MIN_STEM_LENGTH = 3;
const VOWELS = "aeiou";
const SILENT_E = "e";
/** carries and carried end in i once the ending and the e are cut; carry and carrying end in y. */
const ENDING_I = "i";
const ENDING_Y = "y";
/** Negative indexes count from the end of the word. */
const LAST_LETTER = -1;
const LETTER_BEFORE_LAST = -2;

/**
 * The shared stem of a regular verb's forms, lower-case: stops, stop, stopping and stopped all
 * give "stop"; closes, closing and closed give "clos"; passes and passing give "pas"; carries
 * and carrying give "carry". One ending is cut, then a final e (passe, close), then a doubled
 * final consonant (stopp, pass), and a final i becomes y (carri). Irregular verbs (ran, took)
 * are out of scope. Known edge cases: skis and sky share a stem; agrees and agreed, and focus
 * and focuses, do not.
 */
export function verbStem(word: string): string {
  let stem = word.toLowerCase();
  const ending = VERB_ENDINGS.find((suffix) => stem.endsWith(suffix) && stem.length - suffix.length >= MIN_STEM_LENGTH);
  if (ending) stem = stem.slice(0, -ending.length);
  if (stem.length > MIN_STEM_LENGTH && stem.endsWith(SILENT_E)) stem = stem.slice(0, LAST_LETTER);
  const last = stem.at(LAST_LETTER) ?? "";
  if (stem.length > MIN_STEM_LENGTH && last === stem.at(LETTER_BEFORE_LAST) && !VOWELS.includes(last)) stem = stem.slice(0, LAST_LETTER);
  return stem.endsWith(ENDING_I) ? stem.slice(0, LAST_LETTER) + ENDING_Y : stem;
}
