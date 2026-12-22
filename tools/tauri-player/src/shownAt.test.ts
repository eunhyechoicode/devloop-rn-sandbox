import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Timeline } from './loadStory.ts';
import { pickAfterPress, shownAt } from './shownAt.ts';

// The sample's first scene, with a second line so that a mix-up shows.
const TIMELINE: Timeline = {
  duration: 5,
  visual: [{ video: 'media/video/s001.mp4', from: 0, to: 5 }],
  lines: [
    { id: 's001.l1', from: 0.5, to: 2.5 },
    { id: 's001.l2', from: 2.5, to: 2.75 },
  ],
  events: [{ type: 'choice', at: 3, limit: 2 }],
};

test('a line shows from its start until just before its end', () => {
  for (const [time, lineId] of [
    [0, undefined],
    [0.49, undefined],
    [0.5, 's001.l1'],
    [2.49, 's001.l1'],
    [2.5, 's001.l2'],
    [2.75, undefined],
  ] as const) {
    assert.equal(shownAt(TIMELINE, time).lineId, lineId, `at ${time}`);
  }
});

test('the choice is open from its start until just before its limit is over', () => {
  for (const [time, choiceOpen] of [
    [0, false],
    [2.99, false],
    [3, true],
    [4.99, true],
    [5, false],
  ] as const) {
    assert.equal(shownAt(TIMELINE, time).choiceOpen, choiceOpen, `at ${time}`);
  }
});

test('without lines and events nothing shows', () => {
  const bare = { duration: 5, visual: TIMELINE.visual } as Timeline;
  assert.deepEqual(shownAt(bare, 3), { lineId: undefined, choiceOpen: false });
});

test('an event of another type opens no choice', () => {
  const events = [{ type: 'other', at: 3, limit: 2 }] as unknown as Timeline['events'];
  assert.equal(shownAt({ ...TIMELINE, events }, 3).choiceOpen, false);
});

test('a press counts only while the choice is open', () => {
  for (const [time, pick] of [
    [2.99, undefined],
    [3, 's001.c2'],
    [4.99, 's001.c2'],
    [5, undefined],
  ] as const) {
    assert.equal(pickAfterPress(TIMELINE, time, undefined, 's001.c2'), pick, `at ${time}`);
  }
});

test('the first press stays the pick', () => {
  assert.equal(pickAfterPress(TIMELINE, 4, 's001.c1', 's001.c2'), 's001.c1');
  assert.equal(pickAfterPress(TIMELINE, 5, 's001.c1', 's001.c2'), 's001.c1');
});
