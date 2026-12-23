export enum YesNoQuestion {
  Colours = "colours_match",
  Action = "action_matches",
  OneCameraMove = "one_camera_move",
  NoGlitches = "no_glitches",
}
export const YES_NO_INSTRUCTIONS: Record<YesNoQuestion, string> = {
  [YesNoQuestion.Colours]: "Do the colours in the video match the colours the scene describes?",
  [YesNoQuestion.Action]: "Does the action in the video match the action the scene describes?",
  [YesNoQuestion.OneCameraMove]: "Does the video use exactly one camera move?",
  [YesNoQuestion.NoGlitches]: "Is the video free of visible glitches (warping, flicker, broken objects or bodies)?",
};
export const QUALITY_QUESTION = "overall_quality";
/** Five levels; the API numbers them from 0, so the score is the level index + 1 (1 to 5). */
export const QUALITY_LEVELS = ["poor", "weak", "acceptable", "good", "excellent"];
