import { useEffect, useState } from 'react';
import { loadStory, type LoadedStory } from './loadStory.ts';
import { Player } from './player/Player.tsx';

type PageState =
  | { status: 'loading' }
  | { status: 'failed'; message: string }
  | { status: 'loaded'; story: LoadedStory };

const usePageState = (): PageState => {
  const [state, setState] = useState<PageState>({ status: 'loading' });
  useEffect(() => {
    const controller = new AbortController();
    // A load that was aborted shows nothing any more, neither its story nor its failure.
    const show = (next: PageState) => {
      if (!controller.signal.aborted) setState(next);
    };
    loadStory(fetch, controller.signal).then(
      (story) => show({ status: 'loaded', story }),
      (error: Error) => show({ status: 'failed', message: error.message }),
    );
    return () => controller.abort();
  }, []);
  return state;
};

export const App = () => {
  const state = usePageState();
  if (state.status === 'loading') return <p>Loading the story...</p>;
  if (state.status === 'failed') return <p>{state.message}</p>;
  return (
    <main>
      <h1>{state.story.title}</h1>
      <Player story={state.story} />
    </main>
  );
};
