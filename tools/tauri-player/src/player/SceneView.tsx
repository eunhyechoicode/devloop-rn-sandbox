import type { LoadedStory } from '../loadStory.ts';
import type { StoryScene } from '../nextSceneId.ts';
import { shownAt } from '../shownAt.ts';
import { STATUS, type Playback } from './usePlayback.ts';

const PLAY_LABEL = 'Play';
const PAUSE_LABEL = 'Pause';
const WAITING_TEXT = 'Waiting for the clip...';
// The place of the subtitle keeps its height, so that nothing below it moves.
const SUBTITLE_STYLE = { height: '3em' };

const choiceIdsOf = (scene: StoryScene): string[] =>
  (scene.next ?? []).flatMap((entry) => ('choice' in entry ? [entry.choice] : []));

const playbackText = (sceneId: string, { status, refusal, failure }: Playback): string =>
  [
    status === STATUS.waiting && WAITING_TEXT,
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
export const SceneView = ({ story, scene, time, playback, ...on }: SceneViewProps) => {
  const { lineId, choiceOpen } = shownAt(story.timelines[scene.id], time);
  const textOf = (id: string) => story.texts[id] ?? id;
  const choiceIds = choiceOpen ? choiceIdsOf(scene) : [];
  const stopped = playback.status === STATUS.stopped;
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
