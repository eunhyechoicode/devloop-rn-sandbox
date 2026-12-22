// Packs named pieces into one .youstory file: a fixed-size text header, a JSON index, then the
// uncompressed pieces back to back. Importing this file runs nothing. Started from the command
// line, it makes three clips with ffmpeg and writes the sample story to ../sample/.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { Buffer } from 'node:buffer';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const HEADER_SIZE = 4096;
export const HEADER_FIRST_LINE = 'YOUSTORY/1 play';
export const HEADER_NUMBER_DIGITS = 12;
export const HEADER_PADDING = ' ';
export const PACK_VERSION = 1;
export const MANIFEST_NAME = 'manifest.json';
export const STORY_NAME = 'story.json';
export const TRACK_ID = 'en';
export const TEXT_TRACK_NAME = `tracks/${TRACK_ID}/text.json`;

// The order of the piece kinds in the file; a name that matches none of them is refused.
const PIECE_KINDS = [
  (name) => name === MANIFEST_NAME,
  (name) => name === STORY_NAME,
  (name) => /^timeline\/[^/]+\.json$/.test(name),
  (name) => name === TEXT_TRACK_NAME,
  (name) => /^media\/video\/[^/]+\.mp4$/.test(name),
];

const kindRank = (name) => {
  const rank = PIECE_KINDS.findIndex((matches) => matches(name));
  if (rank === -1) throw new Error(`unknown piece name: ${name}`);
  return rank;
};

export const orderPieces = (pieces) =>
  [...pieces].sort(
    (first, second) =>
      kindRank(first.name) - kindRank(second.name) || first.name.localeCompare(second.name),
  );

const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');

// The manifest lists every piece but itself in `blobs`, with its SHA-256 and size.
export const buildManifest = (titleEn, pieces) => {
  const blobs = {};
  for (const piece of orderPieces(pieces)) {
    blobs[piece.name] = { sha256: sha256(piece.bytes), size: piece.bytes.length };
  }
  const manifest = {
    format: '1.0',
    kind: 'play',
    title: { en: titleEn },
    entry: STORY_NAME,
    tracks: [{ id: TRACK_ID, kinds: ['text'], default: true }],
    blobs,
  };
  return { name: MANIFEST_NAME, bytes: Buffer.from(JSON.stringify(manifest), 'utf8') };
};

const encodeIndex = (entries) =>
  Buffer.from(JSON.stringify({ pack: PACK_VERSION, entries }), 'utf8');

const placePieces = (pieces, firstOffset) => {
  let offset = firstOffset;
  return pieces.map((piece) => {
    const entry = { name: piece.name, offset, size: piece.bytes.length };
    offset += piece.bytes.length;
    return entry;
  });
};

// The piece offsets depend on the index's own length, which depends on the offsets' digits:
// repeat until the length no longer changes.
const settleIndex = (pieces) => {
  let indexBytes = encodeIndex(placePieces(pieces, HEADER_SIZE));
  for (;;) {
    const settled = encodeIndex(placePieces(pieces, HEADER_SIZE + indexBytes.length));
    if (settled.length === indexBytes.length) return settled;
    indexBytes = settled;
  }
};

const padNumber = (value) => String(value).padStart(HEADER_NUMBER_DIGITS, '0');

const buildHeader = (indexLength) => {
  const indexLine = `index ${padNumber(HEADER_SIZE)} ${padNumber(indexLength)}`;
  const text = Buffer.from(`${HEADER_FIRST_LINE}\n${indexLine}\n`, 'utf8');
  return Buffer.concat([text, Buffer.alloc(HEADER_SIZE - text.length, HEADER_PADDING)]);
};

// Returns the bytes of one .youstory file holding a new manifest.json and the given pieces.
export const packYoustory = (titleEn, pieces) => {
  const ordered = orderPieces([buildManifest(titleEn, pieces), ...pieces]);
  const indexBytes = settleIndex(ordered);
  return Buffer.concat([
    buildHeader(indexBytes.length),
    indexBytes,
    ...ordered.map((piece) => piece.bytes),
  ]);
};

// The sample story: s001 offers a choice between s002 and s003, which are endings.
export const SAMPLE_TITLE_EN = 'Sample story';
export const SAMPLE_SCENES = [
  { id: 's001', colour: 'navy', toneHertz: 440, line: 'Which way?' },
  { id: 's002', colour: 'darkgreen', toneHertz: 554, line: 'You took the forest path.' },
  { id: 's003', colour: 'maroon', toneHertz: 659, line: 'You took the river path.' },
];
const START_SCENE_CHOICES = [
  { id: 's001.c1', to: 's002', text: 'Forest path' },
  { id: 's001.c2', to: 's003', text: 'River path' },
];
const START_SCENE_DEFAULT = 's002';
export const CLIP_SECONDS = 5;
const LINE_FROM_SECONDS = 0.5;
const LINE_TO_SECONDS = 2.5;
const CHOICE_AT_SECONDS = 3.0;
const CHOICE_LIMIT_SECONDS = 2.0;

const timelineName = (sceneId) => `timeline/${sceneId}.json`;
const videoName = (sceneId) => `media/video/${sceneId}.mp4`;
const lineId = (sceneId) => `${sceneId}.l1`;
const jsonPiece = (name, value) => ({ name, bytes: Buffer.from(JSON.stringify(value), 'utf8') });

const sceneNext = (sceneId) => {
  if (sceneId !== SAMPLE_SCENES[0].id) return [];
  const choices = START_SCENE_CHOICES.map((choice) => ({ choice: choice.id, to: choice.to }));
  return [...choices, { default: true, to: START_SCENE_DEFAULT }];
};

const buildStory = () => ({
  scenes: SAMPLE_SCENES.map((scene) => ({
    id: scene.id,
    timeline: timelineName(scene.id),
    next: sceneNext(scene.id),
  })),
});

const sceneEvents = (sceneId) =>
  sceneId === SAMPLE_SCENES[0].id
    ? [{ type: 'choice', at: CHOICE_AT_SECONDS, limit: CHOICE_LIMIT_SECONDS }]
    : [];

const buildTimeline = (sceneId) => ({
  scene: sceneId,
  duration: CLIP_SECONDS,
  visual: [{ video: videoName(sceneId), from: 0, to: CLIP_SECONDS }],
  lines: [{ id: lineId(sceneId), from: LINE_FROM_SECONDS, to: LINE_TO_SECONDS }],
  events: sceneEvents(sceneId),
});

const buildTextTrack = () => {
  const texts = {};
  for (const scene of SAMPLE_SCENES) texts[lineId(scene.id)] = scene.line;
  for (const choice of START_SCENE_CHOICES) texts[choice.id] = choice.text;
  return texts;
};

// The pieces of the sample story; clips holds one clip's bytes per scene, in SAMPLE_SCENES order.
export const buildSamplePieces = (clips) => [
  jsonPiece(STORY_NAME, buildStory()),
  ...SAMPLE_SCENES.map((scene) => jsonPiece(timelineName(scene.id), buildTimeline(scene.id))),
  jsonPiece(TEXT_TRACK_NAME, buildTextTrack()),
  ...SAMPLE_SCENES.map((scene, position) => ({
    name: videoName(scene.id),
    bytes: clips[position],
  })),
];

// ffmpeg makes each clip from its built-in colour and tone sources: H.264 + AAC, 30 fps,
// a keyframe every second, faststart.
const FRAMES_PER_SECOND = 30;
const KEYFRAME_INTERVAL_SECONDS = 1;
const CLIP_SIZE = '640x360';
const SAMPLE_DIR = fileURLToPath(new URL('../sample/', import.meta.url));
const SAMPLE_FILE = `${SAMPLE_DIR}sample.youstory`;

const ffmpegArguments = (scene, clipPath) => {
  const keyframeFrames = String(FRAMES_PER_SECOND * KEYFRAME_INTERVAL_SECONDS);
  return [
    '-v', 'error', '-y',
    '-f', 'lavfi',
    '-i', `color=c=${scene.colour}:s=${CLIP_SIZE}:r=${FRAMES_PER_SECOND}:d=${CLIP_SECONDS}`,
    '-f', 'lavfi',
    '-i', `sine=frequency=${scene.toneHertz}:duration=${CLIP_SECONDS}`,
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-r', String(FRAMES_PER_SECOND),
    '-g', keyframeFrames, '-keyint_min', keyframeFrames, '-sc_threshold', '0',
    '-c:a', 'aac', '-shortest', '-movflags', '+faststart',
    clipPath,
  ];
};

const makeClip = (scene) => {
  const clipPath = `${SAMPLE_DIR}${scene.id}.mp4`;
  const run = spawnSync('ffmpeg', ffmpegArguments(scene, clipPath), { encoding: 'utf8' });
  if (run.error?.code === 'ENOENT') throw new Error('ffmpeg not found on PATH');
  if (run.error || run.status !== 0) {
    const reason = run.error?.message ?? run.stderr.trim().split('\n')[0];
    throw new Error(`ffmpeg failed for ${scene.id}: ${reason}`);
  }
  return readFileSync(clipPath);
};

const writeSample = () => {
  mkdirSync(SAMPLE_DIR, { recursive: true });
  const clips = SAMPLE_SCENES.map(makeClip);
  writeFileSync(SAMPLE_FILE, packYoustory(SAMPLE_TITLE_EN, buildSamplePieces(clips)));
  console.log(`wrote ${SAMPLE_FILE}`);
};

if (import.meta.main) {
  try {
    writeSample();
  } catch (error) {
    console.error(`make-sample: ${error.message}`);
    process.exit(1);
  }
}
