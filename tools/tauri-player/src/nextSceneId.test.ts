import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nextSceneId, type SceneNext, type StoryScene } from './nextSceneId.ts';

const FIRST_CHOICE = { choice: 's001.c1', to: 's002' };
const SECOND_CHOICE = { choice: 's001.c2', to: 's003' };
// Unlike the sample's, the default leads to a scene of its own, so that a mix-up shows.
const DEFAULT = { default: true, to: 's004' } as const;

const sceneWith = (...next: SceneNext[]): StoryScene => ({
  id: 's001',
  timeline: 'timeline/s001.json',
  next,
});
const CHOICE_SCENE = sceneWith(FIRST_CHOICE, SECOND_CHOICE, DEFAULT);

test('the first choice leads to its scene', () => {
  assert.equal(nextSceneId(CHOICE_SCENE, 's001.c1'), 's002');
});

test('the second choice leads to its scene', () => {
  assert.equal(nextSceneId(CHOICE_SCENE, 's001.c2'), 's003');
});

test('without a pick the default is taken', () => {
  assert.equal(nextSceneId(CHOICE_SCENE), 's004');
});

test('after the last scene the story has ended', () => {
  assert.equal(nextSceneId(sceneWith()), undefined);
  const withoutNext = { id: 's001', timeline: 'timeline/s001.json' } as StoryScene;
  assert.equal(nextSceneId(withoutNext), undefined);
});

test('a pick that the scene does not have counts as no pick', () => {
  assert.equal(nextSceneId(CHOICE_SCENE, 's009.c1'), 's004');
});

test('without a default, no pick or an unknown one ends the story', () => {
  const scene = sceneWith(FIRST_CHOICE, SECOND_CHOICE);
  assert.equal(nextSceneId(scene), undefined);
  assert.equal(nextSceneId(scene, 's009.c1'), undefined);
});
