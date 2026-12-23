import { useEffect, useRef, useState } from 'react';
import type { VideoRef, Visit } from './useScenes.ts';

const NO_MESSAGE_TEXT = 'no message';
// What play() is rejected with when a pause or another clip comes before the clip runs.
const INTERRUPTED = 'AbortError';

export const STATUS = { waiting: 'waiting', playing: 'playing', stopped: 'stopped' } as const;

export type Playback = {
  status: (typeof STATUS)[keyof typeof STATUS];
  /** Why play() was rejected. */
  refusal?: string;
  /** What the element's error event said. */
  failure?: string;
};
const WAITING: Playback = { status: STATUS.waiting };

const failureText = (error: MediaError | null): string =>
  `MediaError code ${error?.code}, ${error?.message || NO_MESSAGE_TEXT}`;

// Starts the clip of each visit, and follows what the element says about its playback.
export const usePlayback = (videoRef: VideoRef, visit: Visit, address: string | undefined) => {
  const [playback, setPlayback] = useState(WAITING);
  const attempt = useRef(0);
  const change = (part: Playback) => setPlayback((before) => ({ ...before, ...part }));

  const play = () => {
    attempt.current += 1;
    const thisAttempt = attempt.current;
    videoRef.current?.play().catch((error: Error) => {
      if (thisAttempt !== attempt.current || error.name === INTERRUPTED) return;
      change({ status: STATUS.stopped, refusal: error.name });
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
    onPlay: () => change({ status: STATUS.waiting, refusal: undefined }),
    onWaiting: () => change({ status: STATUS.waiting }),
    onPlaying: () => change({ status: STATUS.playing, refusal: undefined }),
    onPause: () => change({ status: STATUS.stopped }),
    onError: () =>
      change({ status: STATUS.stopped, failure: failureText(videoRef.current?.error ?? null) }),
  };
  return { playback, play, mediaEvents };
};
