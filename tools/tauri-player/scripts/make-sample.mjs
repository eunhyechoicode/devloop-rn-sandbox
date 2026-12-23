// The sample story, as pieces for youstory.mjs. Importing this file runs nothing. Started from the
// command line, it makes three clips with ffmpeg and writes the sample story to ../sample/.
import { spawnSync } from 'node:child_process';
import { Buffer } from 'node:buffer';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { STORY_NAME, TEXT_TRACK_NAME, packYoustory } from './youstory.mjs';

// The sample story: s001 offers a choice between s002 and s003, which are endings.
export const SAMPLE_TITLE_EN = 'Sample story';
const SAMPLE_SCENES = [
  { id: 's001', colour: 'navy', toneHertz: 440, line: 'Which way?' },
  { id: 's002', colour: 'darkgreen', toneHertz: 554, line: 'You took the forest path.' },
  { id: 's003', colour: 'maroon', toneHertz: 659, line: 'You took the river path.' },
];
const START_SCENE_CHOICES = [
  { id: 's001.c1', to: 's002', text: 'Forest path' },
  { id: 's001.c2', to: 's003', text: 'River path' },
];
const START_SCENE_DEFAULT = 's002';
const CLIP_SECONDS = 5;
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
