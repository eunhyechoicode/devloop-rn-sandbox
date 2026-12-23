import { useEffect, useRef, useState, type RefObject } from 'react';
import type { LoadedStory } from '../loadStory.ts';
import { nextSceneId } from '../nextSceneId.ts';
import { pickAfterPress } from '../shownAt.ts';

// One showing of a scene, or of the end when there is no scene id. Each one is a new object, so
// playback also starts when the same scene comes again.
export type Visit = { sceneId?: string };

export type VideoRef = RefObject<HTMLVideoElement | null>;

// Which scene is on, and the way to the next one.
export const useScenes = (videoRef: VideoRef, story: LoadedStory) => {
  const [visit, setVisit] = useState<Visit>({ sceneId: story.scenes[0].id });
  const scene = story.scenes.find(({ id }) => id === visit.sceneId);
  const pick = useRef<string>(undefined);
  useEffect(() => {
    pick.current = undefined;
  }, [visit]);

  const choose = (choiceId: string) => {
    if (!scene || !videoRef.current) return;
    const { currentTime } = videoRef.current;
    const timeline = story.timelines[scene.id];
    pick.current = pickAfterPress(timeline, currentTime, pick.current, choiceId);
  };
  const goOn = () => {
    if (scene) setVisit({ sceneId: nextSceneId(scene, pick.current) });
  };
  const restart = () => setVisit({ sceneId: story.scenes[0].id });
  return { visit, scene, choose, goOn, restart };
};
