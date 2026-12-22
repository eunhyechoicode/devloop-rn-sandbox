// What shows at a given time of a scene's clip, and which press of a choice counts.
import type { Timeline } from './loadStory.ts';

export type Shown = { lineId?: string; choiceOpen: boolean };

// The start belongs to the span, the end does not.
const isWithin = (time: number, from: number, to: number): boolean => from <= time && time < to;

/** A hand-made timeline may have no lines or no events. */
export const shownAt = ({ lines = [], events = [] }: Timeline, time: number): Shown => ({
  lineId: lines.find((line) => isWithin(time, line.from, line.to))?.id,
  choiceOpen: events.some(
    ({ type, at, limit }) => type === 'choice' && isWithin(time, at, at + limit),
  ),
});

/** The pick after a press: the first press counts, and only while the choice is open. */
export const pickAfterPress = (
  timeline: Timeline,
  time: number,
  pick: string | undefined,
  pressedId: string,
): string | undefined => pick ?? (shownAt(timeline, time).choiceOpen ? pressedId : undefined);
