import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadStory } from './loadStory.ts';

const MANIFEST_ADDRESS = 'youstory://localhost/m/current';
const SCENES = [
  { id: 's001', timeline: 'timeline/s001.json', next: [{ default: true, to: 's002' }] },
  { id: 's002', timeline: 'timeline/s002.json', next: [] },
];
const TIMELINE_1 = {
  duration: 5,
  visual: [{ video: 'media/video/s001.mp4', from: 0, to: 5 }],
  lines: [{ id: 's001.l1', from: 0.5, to: 2.5 }],
  events: [{ type: 'choice', at: 3, limit: 2 }],
};
const TIMELINE_2 = {
  duration: 6,
  visual: [{ video: 'media/video/s002.mp4', from: 0, to: 6 }],
  lines: [],
  events: [],
};
const TEXTS = { 's001.l1': 'Which way?' };
const BLOBS = {
  'story.json': { sha256: 'a0' },
  'tracks/en/text.json': { sha256: 'b1' },
  'timeline/s001.json': { sha256: 'c2' },
  'timeline/s002.json': { sha256: 'd3' },
  'media/video/s001.mp4': { sha256: 'e4' },
  'media/video/s002.mp4': { sha256: 'f5' },
};
const MANIFEST = { title: { en: 'Sample story' }, entry: 'story.json', blobs: BLOBS };

type Answer = () => Response;
const json = (value: unknown): Answer => () => new Response(JSON.stringify(value));
const ANSWERS: Record<string, Answer> = {
  [MANIFEST_ADDRESS]: json(MANIFEST),
  'youstory://localhost/b/a0': json({ scenes: SCENES }),
  'youstory://localhost/b/b1': json(TEXTS),
  'youstory://localhost/b/c2': json(TIMELINE_1),
  'youstory://localhost/b/d3': json(TIMELINE_2),
};

// Loads the story with some of the answers replaced.
const load = (changed: Record<string, Answer> = {}) => {
  const answers = { ...ANSWERS, ...changed };
  const fakeFetch = async (address: unknown) => answers[String(address)]();
  return loadStory(fakeFetch, new AbortController().signal);
};

const assertFails = (changed: Record<string, Answer>, message: string | RegExp) =>
  assert.rejects(load(changed), { message });

test('everything that the player needs is loaded', async () => {
  assert.deepEqual(await load(), {
    title: 'Sample story',
    scenes: SCENES,
    timelines: { s001: TIMELINE_1, s002: TIMELINE_2 },
    texts: TEXTS,
    videoAddresses: {
      'media/video/s001.mp4': 'youstory://localhost/b/e4',
      'media/video/s002.mp4': 'youstory://localhost/b/f5',
    },
  });
});

test('a status that is not 2xx gives the piece, the status and the reason', async () => {
  await assertFails(
    { [MANIFEST_ADDRESS]: () => new Response('cannot open the file', { status: 500 }) },
    'Cannot load manifest.json: status 500, cannot open the file',
  );
  await assertFails(
    { 'youstory://localhost/b/d3': () => new Response('nothing here', { status: 404 }) },
    'Cannot load timeline/s002.json: status 404, nothing here',
  );
});

test('a name that is not in blobs is named, for a loaded piece and for a video', async () => {
  for (const name of ['tracks/en/text.json', 'media/video/s002.mp4']) {
    const blobs = { ...BLOBS, [name]: undefined };
    await assertFails(
      { [MANIFEST_ADDRESS]: json({ ...MANIFEST, blobs }) },
      `Cannot load ${name}: manifest.json does not list it in blobs`,
    );
  }
});

test('text that is not valid JSON names the piece', async () => {
  await assertFails(
    { 'youstory://localhost/b/a0': () => new Response('{"scenes":') },
    /^Cannot read story\.json: not valid JSON \(.+\)$/,
  );
});

test('a rejected fetch gives the piece and its message', async () => {
  const reject = () => {
    throw new TypeError('Load failed');
  };
  await assertFails(
    { 'youstory://localhost/b/c2': reject },
    'Cannot load timeline/s001.json: Load failed',
  );
});

const secondSceneWithout = (field: 'id' | 'timeline') => ({
  scenes: [SCENES[0], { ...SCENES[1], [field]: undefined }],
});

test('a field that is needed but absent is named', async () => {
  for (const [address, value, message] of [
    [MANIFEST_ADDRESS, { ...MANIFEST, title: undefined }, 'manifest.json: it has no title.en'],
    [MANIFEST_ADDRESS, { ...MANIFEST, entry: undefined }, 'manifest.json: it has no entry'],
    [MANIFEST_ADDRESS, { ...MANIFEST, blobs: undefined }, 'manifest.json: it has no blobs'],
    ['youstory://localhost/b/a0', {}, 'story.json: it has no scenes'],
    ['youstory://localhost/b/a0', { scenes: [] }, 'story.json: it has no scenes'],
    ['youstory://localhost/b/a0', secondSceneWithout('id'), 'story.json: it has no scenes[1].id'],
    [
      'youstory://localhost/b/a0',
      secondSceneWithout('timeline'),
      'story.json: it has no scenes[1].timeline',
    ],
    ['youstory://localhost/b/d3', {}, 'timeline/s002.json: it has no visual'],
    [
      'youstory://localhost/b/d3',
      { visual: [TIMELINE_2.visual[0], { from: 0, to: 6 }] },
      'timeline/s002.json: it has no visual[1].video',
    ],
  ] as const) {
    await assertFails({ [address]: json(value) }, `Cannot use ${message}`);
  }
});
