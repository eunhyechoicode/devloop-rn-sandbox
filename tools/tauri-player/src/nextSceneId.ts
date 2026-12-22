// Which scene comes after the current one. The types are the scenes of story.json, as
// ../scripts/make-sample.mjs writes them.
export type SceneNext = { choice: string; to: string } | { default: true; to: string };

export type StoryScene = {
  id: string;
  timeline: string;
  next: SceneNext[];
};

// The scene of the picked choice; without a pick, or with one that the scene does not have, the
// default. undefined: the story has ended.
export const nextSceneId = (scene: StoryScene, pickedChoiceId?: string): string | undefined => {
  const picked = scene.next.find((entry) => 'choice' in entry && entry.choice === pickedChoiceId);
  const fallback = scene.next.find((entry) => 'default' in entry);
  return (picked ?? fallback)?.to;
};
