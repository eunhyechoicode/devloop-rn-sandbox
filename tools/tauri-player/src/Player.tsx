// Plays the story scene by scene. One <video> element stays on the page for the whole story: the
// web view may allow sound only in the element that a click has started.
import { useEffect, useRef, useState, type RefObject } from 'react';
import type { LoadedStory } from './loadStory.ts';
import { nextSceneId, type StoryScene } from './nextSceneId.ts';
import { pickAfterPress, shownAt } from './shownAt.ts';

const PLAY_LABEL = 'Play';
const PAUSE_LABEL = 'Pause';
const RESTART_LABEL = 'Restart';
const WAITING_TEXT = 'Waiting for the clip...';
const END_TEXT = 'The end';
const NO_MESSAGE_TEXT = 'no message';
const NO_CLIP_TEXT = 'cannot be played: it is not in the story or has no video';
// The place of the subtitle keeps its height, so that nothing below it moves.
const SUBTITLE_STYLE = { height: '3em' };
// What play() is rejected with when a pause or another clip comes before the clip runs.
const INTERRUPTED = 'AbortError';

// One showing of a scene, or of the end when there is no scene id. Each one is a new object, so
// playback also starts when the same scene comes again.
type Visit = { sceneId?: string };

type Playback = {
  status: 'waiting' | 'playing' | 'stopped';
  /** Why play() was rejected. */
  refusal?: string;
  /** What the element's error event said. */
  failure?: string;
};
const WAITING: Playback = { status: 'waiting' };

type VideoRef = RefObject<HTMLVideoElement | null>;

const failureText = (error: MediaError | null): string =>
  `MediaError code ${error?.code}, ${error?.message || NO_MESSAGE_TEXT}`;

// Starts the clip of each visit, and follows what the element says about its playback.
const usePlayback = (videoRef: VideoRef, visit: Visit, address: string | undefined) => {
  const [playback, setPlayback] = useState(WAITING);
  const attempt = useRef(0);
  const change = (part: Playback) => setPlayback((before) => ({ ...before, ...part }));

  const play = () => {
    attempt.current += 1;
    const thisAttempt = attempt.current;
    videoRef.current?.play().catch((error: Error) => {
      if (thisAttempt !== attempt.current || error.name === INTERRUPTED) return;
      change({ status: 'stopped', refusal: error.name });
    });
  };

  // Runs after the visit's address is in the element.
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !address) return;
    setPlayback(WAITING);
    play();
    return () => {
      attempt.current += 1;
      video.pause();
    };
  }, [visit]);

  // A failure stays until the next visit: the element can say `playing` after an error, yet stand
  // still.
  const mediaEvents = {
    onPlay: () => change({ status: 'waiting', refusal: undefined }),
    onWaiting: () => change({ status: 'waiting' }),
    onPlaying: () => change({ status: 'playing', refusal: undefined }),
    onPause: () => change({ status: 'stopped' }),
    onError: () =>
      change({ status: 'stopped', failure: failureText(videoRef.current?.error ?? null) }),
  };
  return { playback, play, mediaEvents };
};

// The clip's own time: read on each frame while it runs, and by readTime on a pause or a seek.
const useClipTime = (videoRef: VideoRef, visit: Visit, running: boolean) => {
  const [lastRead, setLastRead] = useState({ visit, time: 0 });
  const readTime = () => setLastRead({ visit, time: videoRef.current?.currentTime ?? 0 });

  useEffect(() => {
    if (!running) return;
    let frame = 0;
    const follow = () => {
      readTime();
      frame = requestAnimationFrame(follow);
    };
    follow();
    return () => cancelAnimationFrame(frame);
  }, [visit, running]);

  // A time that was read during the visit before says nothing about this one.
  return { time: lastRead.visit === visit ? lastRead.time : 0, readTime };
};

// Which scene is on, and the way to the next one.
const useScenes = (videoRef: VideoRef, story: LoadedStory) => {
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

const clipAddressOf = (story: LoadedStory, scene: StoryScene): string | undefined =>
  story.videoAddresses[story.timelines[scene.id].visual[0]?.video];

const choiceIdsOf = (scene: StoryScene): string[] =>
  (scene.next ?? []).flatMap((entry) => ('choice' in entry ? [entry.choice] : []));

const playbackText = (sceneId: string, { status, refusal, failure }: Playback): string =>
  [
    status === 'waiting' && WAITING_TEXT,
    refusal && `Scene ${sceneId} did not start: ${refusal}.`,
    failure && `Scene ${sceneId} cannot be played: ${failure}`,
  ]
    .filter(Boolean)
    .join(' ');

type SceneViewProps = {
  story: LoadedStory;
  scene: StoryScene;
  time: number;
  playback: Playback;
  onPlay: () => void;
  onPause: () => void;
  onChoice: (choiceId: string) => void;
};

// What went wrong stands next to the Play button: below the choices it would be out of the window.
const SceneView = ({ story, scene, time, playback, ...on }: SceneViewProps) => {
  const { lineId, choiceOpen } = shownAt(story.timelines[scene.id], time);
  const textOf = (id: string) => story.texts[id] ?? id;
  const choiceIds = choiceOpen ? choiceIdsOf(scene) : [];
  const stopped = playback.status === 'stopped';
  return (
    <>
      <p style={SUBTITLE_STYLE}>{lineId && textOf(lineId)}</p>
      <p>
        <button type="button" onClick={stopped ? on.onPlay : on.onPause}>
          {stopped ? PLAY_LABEL : PAUSE_LABEL}
        </button>{' '}
        {playbackText(scene.id, playback)}
      </p>
      <p>
        {choiceIds.map((choiceId) => (
          <button key={choiceId} type="button" onClick={() => on.onChoice(choiceId)}>
            {textOf(choiceId)}
          </button>
        ))}
      </p>
    </>
  );
};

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
  const { time, readTime } = useClipTime(videoRef, visit, playback.status !== 'stopped');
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
