// Plays the story scene by scene. One <video> element stays on the page for the whole story: the
// web view may allow sound only in the element that a click has started.
import { useRef } from 'react';
import type { LoadedStory } from '../loadStory.ts';
import type { StoryScene } from '../nextSceneId.ts';
import { SceneView } from './SceneView.tsx';
import { useClipTime } from './useClipTime.ts';
import { STATUS, usePlayback } from './usePlayback.ts';
import { useScenes } from './useScenes.ts';

const RESTART_LABEL = 'Restart';
const END_TEXT = 'The end';
const NO_CLIP_TEXT = 'cannot be played: it is not in the story or has no video';

const clipAddressOf = (story: LoadedStory, scene: StoryScene): string | undefined =>
  story.videoAddresses[story.timelines[scene.id].visual[0]?.video];

const TheEnd = ({ onRestart }: { onRestart: () => void }) => (
  <>
    <p>{END_TEXT}</p>
    <button type="button" onClick={onRestart}>
      {RESTART_LABEL}
    </button>
  </>
);

export const Player = ({ story }: { story: LoadedStory }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const { visit, scene, choose, goOn, restart } = useScenes(videoRef, story);
  const address = scene && clipAddressOf(story, scene);
  const { playback, play, mediaEvents } = usePlayback(videoRef, visit, address);
  const { time, readTime } = useClipTime(videoRef, visit, playback.status !== STATUS.stopped);
  const pause = () => videoRef.current?.pause();
  const onPause = () => {
    mediaEvents.onPause();
    readTime();
  };
  const videoEvents = { ...mediaEvents, onPause, onSeeked: readTime, onEnded: goOn };
  const view = { story, time, playback, onPlay: play, onPause: pause, onChoice: choose };

  return (
    <section>
      <video ref={videoRef} src={address} playsInline {...videoEvents} />
      {!visit.sceneId && <TheEnd onRestart={restart} />}
      {visit.sceneId && !address && <p>{`Scene ${visit.sceneId} ${NO_CLIP_TEXT}`}</p>}
      {scene && address && <SceneView scene={scene} {...view} />}
    </section>
  );
};
