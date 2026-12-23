// Packs small fake pieces and reads the file back from its bytes, as a reader would.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { Buffer } from 'node:buffer';
import { SAMPLE_TITLE_EN, buildSamplePieces } from './make-sample.mjs';
import { packYoustory } from './youstory.mjs';

const HEADER_SIZE = 4096;
const SPACE = 0x20;
const INDEX_LINE = /^index (\d{12}) (\d{12})$/;
const TITLE = 'Sample story';

const piece = (name, text) => ({ name, bytes: Buffer.from(text, 'utf8') });

// Passed in an order unlike the file's, with sizes that differ from each other.
const FAKE_PIECES = [
  piece('media/video/b.mp4', 'fake-mp4-bbbbbbbb'),
  piece('timeline/2.json', '{"t":2,"pad":"xx"}'),
  piece('tracks/en/text.json', '{"text":"Hello"}'),
  piece('media/video/a.mp4', 'fake-mp4-a'),
  piece('story.json', '{"story":true}'),
  piece('timeline/1.json', '{"t":1}'),
];
const FILE_ORDER = [
  'manifest.json',
  'story.json',
  'timeline/1.json',
  'timeline/2.json',
  'tracks/en/text.json',
  'media/video/a.mp4',
  'media/video/b.mp4',
];

const NEWLINE = '\n';
const INDEX_LINE_START = `${NEWLINE}index `;

// The header text ends with the newline that ends the index line; the padding comes after it.
const readHeaderLines = (file) => {
  const header = file.subarray(0, HEADER_SIZE);
  const indexLineStart = header.indexOf(INDEX_LINE_START) + NEWLINE.length;
  const textEnd = header.indexOf(NEWLINE, indexLineStart) + NEWLINE.length;
  const text = header.subarray(0, textEnd - NEWLINE.length).toString('utf8');
  return { lines: text.split(NEWLINE), textEnd };
};

const readIndex = (file) => {
  const { lines } = readHeaderLines(file);
  const [, offset, length] = lines.at(-1).match(INDEX_LINE);
  const start = Number(offset);
  return JSON.parse(file.subarray(start, start + Number(length)).toString('utf8'));
};

const readPiece = (file, entry) => file.subarray(entry.offset, entry.offset + entry.size);

const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');

const file = packYoustory(TITLE, FAKE_PIECES);

test('the header is 4,096 bytes of UTF-8 padded with spaces, first and last line as specified', () => {
  const index = readIndex(file);
  const { lines, textEnd } = readHeaderLines(file);
  assert.equal(file[HEADER_SIZE], '{'.charCodeAt(0));
  const padding = file.subarray(textEnd, HEADER_SIZE);
  assert.ok(padding.length > 0);
  assert.ok(padding.every((byte) => byte === SPACE));
  assert.equal(lines[0], 'YOUSTORY/1 play');
  const [, offset, length] = lines.at(-1).match(INDEX_LINE);
  assert.equal(Number(offset), HEADER_SIZE);
  const indexText = file.subarray(HEADER_SIZE, HEADER_SIZE + Number(length)).toString('utf8');
  assert.deepEqual(JSON.parse(indexText), index);
  assert.equal(file[HEADER_SIZE + Number(length) - 1], '}'.charCodeAt(0));
});

test('the index lists the pieces in file order, back to back after the index, to the end', () => {
  const index = readIndex(file);
  assert.equal(index.pack, 1);
  assert.deepEqual(
    index.entries.map((entry) => entry.name),
    FILE_ORDER,
  );
  const { lines } = readHeaderLines(file);
  const [, , length] = lines.at(-1).match(INDEX_LINE);
  let expectedOffset = HEADER_SIZE + Number(length);
  for (const entry of index.entries) {
    assert.equal(entry.offset, expectedOffset, entry.name);
    expectedOffset += entry.size;
  }
  assert.equal(file.length, expectedOffset);
});

const assertEntriesPointAtPieces = (packed, pieces) => {
  const { entries } = readIndex(packed);
  for (const fake of pieces) {
    const entry = entries.find((candidate) => candidate.name === fake.name);
    assert.deepEqual(readPiece(packed, entry), fake.bytes, fake.name);
  }
};

test('every index entry points at exactly the bytes of its piece', () => {
  assertEntriesPointAtPieces(file, FAKE_PIECES);
});

// In this range the offsets of the two clips after the big one reach five digits only once the
// index's own length is counted, so the index grows while it is settled.
const BIG_PIECE_SIZES = { from: 4400, to: 5000 };

test('the entries stay right while offsets grow a digit because of the index length', () => {
  for (let size = BIG_PIECE_SIZES.from; size <= BIG_PIECE_SIZES.to; size += 1) {
    const pieces = [piece('media/video/0.mp4', 'v'.repeat(size)), ...FAKE_PIECES];
    assertEntriesPointAtPieces(packYoustory(TITLE, pieces), pieces);
  }
});

test('manifest.json has the fixed fields and a matching SHA-256 and size for every other piece', () => {
  const index = readIndex(file);
  const manifestEntry = index.entries.find((entry) => entry.name === 'manifest.json');
  const manifest = JSON.parse(readPiece(file, manifestEntry).toString('utf8'));
  assert.equal(manifest.format, '1.0');
  assert.equal(manifest.kind, 'play');
  assert.deepEqual(manifest.title, { en: TITLE });
  assert.equal(manifest.entry, 'story.json');
  assert.deepEqual(manifest.tracks, [{ id: 'en', kinds: ['text'], default: true }]);
  assert.deepEqual(Object.keys(manifest.blobs).sort(), FILE_ORDER.slice(1).sort());
  for (const entry of index.entries.slice(1)) {
    const bytes = readPiece(file, entry);
    assert.deepEqual(manifest.blobs[entry.name], { sha256: sha256(bytes), size: bytes.length });
  }
});

// The sample story, built from three fake clips of different sizes instead of ffmpeg output.
const FAKE_CLIPS = ['clip-one', 'clip-two-xx', 'clip-three-xxxx'].map((text) => Buffer.from(text));
const SCENE_IDS = ['s001', 's002', 's003'];
const CHOICE_EVENT = { type: 'choice', at: 3.0, limit: 2.0 };

const samplePieces = buildSamplePieces(FAKE_CLIPS);
const readSampleJson = (name) =>
  JSON.parse(samplePieces.find((sample) => sample.name === name).bytes.toString('utf8'));

test('story.json starts at s001, which offers s002 and s003 with s002 as default; both end', () => {
  const story = readSampleJson('story.json');
  assert.deepEqual(story.scenes, [
    {
      id: 's001',
      timeline: 'timeline/s001.json',
      next: [
        { choice: 's001.c1', to: 's002' },
        { choice: 's001.c2', to: 's003' },
        { default: true, to: 's002' },
      ],
    },
    { id: 's002', timeline: 'timeline/s002.json', next: [] },
    { id: 's003', timeline: 'timeline/s003.json', next: [] },
  ]);
});

test('each timeline shows its clip and one line; only s001 has the choice at 3.0 s', () => {
  for (const sceneId of SCENE_IDS) {
    const timeline = readSampleJson(`timeline/${sceneId}.json`);
    assert.equal(timeline.scene, sceneId);
    assert.equal(timeline.duration, 5);
    assert.deepEqual(timeline.visual, [{ video: `media/video/${sceneId}.mp4`, from: 0, to: 5 }]);
    assert.equal(timeline.lines.length, 1);
    const [line] = timeline.lines;
    assert.ok(line.from >= 0 && line.from < line.to && line.to <= timeline.duration, sceneId);
    assert.deepEqual(timeline.events, sceneId === 's001' ? [CHOICE_EVENT] : [], sceneId);
  }
});

const SAMPLE_TEXTS = {
  's001.l1': 'Which way?',
  's002.l1': 'You took the forest path.',
  's003.l1': 'You took the river path.',
  's001.c1': 'Forest path',
  's001.c2': 'River path',
};

test('the sample title is "Sample story"', () => {
  assert.equal(SAMPLE_TITLE_EN, 'Sample story');
});

test('the text track is a flat map with the English string for every line and choice ID', () => {
  const texts = readSampleJson('tracks/en/text.json');
  const lineIds = SCENE_IDS.map(
    (sceneId) => readSampleJson(`timeline/${sceneId}.json`).lines[0].id,
  );
  const choiceIds = readSampleJson('story.json')
    .scenes.flatMap((scene) => scene.next)
    .filter((next) => next.choice)
    .map((next) => next.choice);
  assert.deepEqual(Object.keys(texts).sort(), [...lineIds, ...choiceIds].sort());
  assert.deepEqual(texts, SAMPLE_TEXTS);
});

test('packed, every sample clip reads back through the index byte for byte', () => {
  const packed = packYoustory(TITLE, samplePieces);
  const { entries } = readIndex(packed);
  SCENE_IDS.forEach((sceneId, position) => {
    const entry = entries.find((candidate) => candidate.name === `media/video/${sceneId}.mp4`);
    assert.deepEqual(readPiece(packed, entry), FAKE_CLIPS[position], sceneId);
  });
  assertEntriesPointAtPieces(packed, samplePieces);
});
