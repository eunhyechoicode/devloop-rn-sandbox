import { countSentences } from "./countSentences.js";

export enum LengthUnit {
  Sentence = "sentence",
  Word = "word",
}

/** The most a scored text may be long, in one unit: shot text in sentences, a video prompt in words. */
export type LengthLimit = { unit: LengthUnit; max: number };

/** A shot direction: at most two sentences. */
const MAX_SHOT_SENTENCES = 2;
/** A video prompt: at most 60 words, as the video-prompt-writer prompt asks. */
const MAX_VIDEO_PROMPT_WORDS = 60;

export const SHOT_TEXT_LIMIT: LengthLimit = { unit: LengthUnit.Sentence, max: MAX_SHOT_SENTENCES };
export const VIDEO_PROMPT_LIMIT: LengthLimit = { unit: LengthUnit.Word, max: MAX_VIDEO_PROMPT_WORDS };

/** A word: letters or digits, joined by an apostrophe or a hyphen ("rain-soaked", "it's"). Punctuation alone is none. */
const WORD = /[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu;

/** The length of `text` in this unit. */
export function measureLength(text: string, unit: LengthUnit): number {
  return unit === LengthUnit.Sentence ? countSentences(text) : (text.match(WORD) ?? []).length;
}
