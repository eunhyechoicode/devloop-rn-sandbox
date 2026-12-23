import { useEffect, useState } from 'react';
import type { VideoRef, Visit } from './useScenes.ts';

// The clip's own time: read on each frame while it runs, and by readTime on a pause or a seek.
export const useClipTime = (videoRef: VideoRef, visit: Visit, running: boolean) => {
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
