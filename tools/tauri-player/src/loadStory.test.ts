import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadStory } from './loadStory.ts';

const LIST_ADDRESS = 'youstory://localhost/v1/stories';
const STORY_ADDRESS = 'youstory://localhost/v1/stories/sample.youstory';
const MANIFEST_ADDRESS = `${STORY_ADDRESS}/manifest.json`;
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
const answersFor = (file: string, escaped: string): Record<string, Answer> => {
  const address = `${LIST_ADDRESS}/${escaped}`;
  return {
    [LIST_ADDRESS]: json({ stories: [file] }),
    [address]: json({ file, manifest: `/v1/stories/${escaped}/manifest.json` }),
    [`${address}/manifest.json`]: json(MANIFEST),
    [`${address}/blob/a0`]: json({ scenes: SCENES }),
    [`${address}/blob/b1`]: json(TEXTS),
    [`${address}/blob/c2`]: json(TIMELINE_1),
    [`${address}/blob/d3`]: json(TIMELINE_2),
  };
};
const ANSWERS = answersFor('sample.youstory', 'sample.youstory');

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
      'media/video/s001.mp4': `${STORY_ADDRESS}/blob/e4`,
      'media/video/s002.mp4': `${STORY_ADDRESS}/blob/f5`,
    },
  });
});

test('the list, the opening, the manifest and the pieces are asked for in this order', async () => {
  const asked: string[] = [];
  const fakeFetch = async (address: unknown) => {
    asked.push(String(address));
    return ANSWERS[String(address)]();
  };
  await loadStory(fakeFetch, new AbortController().signal);
  assert.deepEqual(asked, [
    LIST_ADDRESS,
    STORY_ADDRESS,
    MANIFEST_ADDRESS,
    ...['a0', 'b1', 'c2', 'd3'].map((sha256) => `${STORY_ADDRESS}/blob/${sha256}`),
  ]);
});

test('the first file of the list is opened by its escaped name', async () => {
  for (const [file, escaped] of [
    ['a b.youstory', 'a%20b.youstory'],
    ['100%.youstory', '100%25.youstory'],
    ['ü?#&+.youstory', '%C3%BC%3F%23%26%2B.youstory'],
  ]) {
    const story = await load({
      ...answersFor(file, escaped),
      [LIST_ADDRESS]: json({ stories: [file, 'sample.youstory'] }),
    });
    const video = story.videoAddresses['media/video/s001.mp4'];
    assert.equal(video, `${LIST_ADDRESS}/${escaped}/blob/e4`);
  }
});

test('the manifest is asked for at the address that the opening gives', async () => {
  await assertFails(
    {
      [STORY_ADDRESS]: json({ file: 'sample.youstory', manifest: '/elsewhere/manifest.json' }),
      'youstory://localhost/elsewhere/manifest.json': () => new Response('gone', { status: 404 }),
    },
    'Cannot load manifest.json: status 404, gone',
  );
});

test('a status that is not 2xx gives the piece, the status and the reason', async () => {
  await assertFails(
    { [LIST_ADDRESS]: () => new Response('nothing here', { status: 404 }) },
    'Cannot load the list of stories: status 404, nothing here',
  );
  await assertFails(
    { [STORY_ADDRESS]: () => new Response('cannot open the file', { status: 500 }) },
    'Cannot load sample.youstory: status 500, cannot open the file',
  );
  await assertFails(
    { [MANIFEST_ADDRESS]: () => new Response('not open yet', { status: 409 }) },
    'Cannot load manifest.json: status 409, not open yet',
  );
  await assertFails(
    { [`${STORY_ADDRESS}/blob/d3`]: () => new Response('nothing here', { status: 404 }) },
    'Cannot load timeline/s002.json: status 404, nothing here',
  );
});

test('an empty list says that there is no file', async () => {
  for (const list of [{ stories: [] }, {}]) {
    await assertFails(
      { [LIST_ADDRESS]: json(list) },
      'Cannot use the list of stories: it has no file that can be opened',
    );
  }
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
    { [`${STORY_ADDRESS}/blob/a0`]: () => new Response('{"scenes":') },
    /^Cannot read story\.json: not valid JSON \(.+\)$/,
  );
});

test('a rejected fetch gives the piece and its message', async () => {
  const reject = () => {
    throw new TypeError('Load failed');
  };
  await assertFails(
    { [`${STORY_ADDRESS}/blob/c2`]: reject },
    'Cannot load timeline/s001.json: Load failed',
  );
});

const secondSceneWithout = (field: 'id' | 'timeline') => ({
  scenes: [SCENES[0], { ...SCENES[1], [field]: undefined }],
});

test('a field that is needed but absent is named', async () => {
  for (const [address, value, message] of [
    [STORY_ADDRESS, {}, 'sample.youstory: it has no manifest'],
    [MANIFEST_ADDRESS, { ...MANIFEST, title: undefined }, 'manifest.json: it has no title.en'],
    [MANIFEST_ADDRESS, { ...MANIFEST, entry: undefined }, 'manifest.json: it has no entry'],
    [MANIFEST_ADDRESS, { ...MANIFEST, blobs: undefined }, 'manifest.json: it has no blobs'],
    [`${STORY_ADDRESS}/blob/a0`, {}, 'story.json: it has no scenes'],
    [`${STORY_ADDRESS}/blob/a0`, { scenes: [] }, 'story.json: it has no scenes'],
    [`${STORY_ADDRESS}/blob/a0`, secondSceneWithout('id'), 'story.json: it has no scenes[1].id'],
    [
      `${STORY_ADDRESS}/blob/a0`,
      secondSceneWithout('timeline'),
      'story.json: it has no scenes[1].timeline',
    ],
    [`${STORY_ADDRESS}/blob/d3`, {}, 'timeline/s002.json: it has no visual'],
    [
      `${STORY_ADDRESS}/blob/d3`,
      { visual: [TIMELINE_2.visual[0], { from: 0, to: 6 }] },
      'timeline/s002.json: it has no visual[1].video',
    ],
  ] as const) {
    await assertFails({ [address]: json(value) }, `Cannot use ${message}`);
  }
});
