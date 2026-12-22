// Loads what the page needs to play the story from the app-internal address (see protocol.rs in
// ../src-tauri/src). The types are the parts of the files that the page uses, as
// ../scripts/make-sample.mjs writes them.
import type { StoryScene } from './nextSceneId.ts';

const BASE_ADDRESS = 'youstory://localhost';
const MANIFEST_ADDRESS = `${BASE_ADDRESS}/m/current`;
const PIECE_ADDRESS_START = `${BASE_ADDRESS}/b/`;
const MANIFEST_NAME = 'manifest.json';
const TEXT_TRACK_NAME = 'tracks/en/text.json';

type Manifest = {
  title: { en: string };
  entry: string;
  blobs: Record<string, { sha256: string }>;
};

export type Timeline = {
  duration: number;
  visual: { video: string; from: number; to: number }[];
  lines: { id: string; from: number; to: number }[];
  events: { type: 'choice'; at: number; limit: number }[];
};

export type LoadedStory = {
  title: string;
  /** At least one; the story starts with the first. */
  scenes: StoryScene[];
  /** By scene id. */
  timelines: Record<string, Timeline>;
  /** By line id and choice id. */
  texts: Record<string, string>;
  /** By the video's name in a timeline. */
  videoAddresses: Record<string, string>;
};

const messageOf = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

const required = <Value>(value: Value | undefined, name: string, field: string): Value => {
  if (value === undefined) throw new Error(`Cannot use ${name}: it has no ${field}`);
  return value;
};

const parseJson = (name: string, text: string) => {
  try {
    return JSON.parse(text);
  } catch (error) {
    throw new Error(`Cannot read ${name}: not valid JSON (${messageOf(error)})`);
  }
};

const addressIn = (blobs: Manifest['blobs'], name: string): string => {
  const blob = blobs[name];
  if (!blob) throw new Error(`Cannot load ${name}: ${MANIFEST_NAME} does not list it in blobs`);
  return `${PIECE_ADDRESS_START}${blob.sha256}`;
};

const fetchText = async (
  fetchAddress: typeof fetch,
  signal: AbortSignal,
  name: string,
  address: string,
): Promise<string> => {
  const failed = (reason: string) => new Error(`Cannot load ${name}: ${reason}`);
  const answer = await fetchAddress(address, { signal })
    .then(async (response) => ({ response, text: await response.text() }))
    .catch((error: unknown) => {
      throw failed(messageOf(error));
    });
  if (!answer.response.ok) throw failed(`status ${answer.response.status}, ${answer.text}`);
  return answer.text;
};

const videoAddressesIn = (
  blobs: Manifest['blobs'],
  scenes: StoryScene[],
  timelines: Timeline[],
): Record<string, string> => {
  const videos = timelines.flatMap((timeline, position) =>
    required(timeline.visual, scenes[position].timeline, 'visual').map((visual) => visual.video),
  );
  return Object.fromEntries(videos.map((video) => [video, addressIn(blobs, video)]));
};

/** Every failure is an error whose message can be shown: which piece, and what happened. */
export const loadStory = async (
  fetchAddress: typeof fetch,
  signal: AbortSignal,
): Promise<LoadedStory> => {
  const loadJson = async (name: string, address: string) =>
    parseJson(name, await fetchText(fetchAddress, signal, name, address));

  const manifest: Manifest = await loadJson(MANIFEST_NAME, MANIFEST_ADDRESS);
  const title = required(manifest.title?.en, MANIFEST_NAME, 'title.en');
  const entry = required(manifest.entry, MANIFEST_NAME, 'entry');
  const blobs = required(manifest.blobs, MANIFEST_NAME, 'blobs');
  const loadPiece = async (name: string) => loadJson(name, addressIn(blobs, name));

  const [story, texts] = await Promise.all([loadPiece(entry), loadPiece(TEXT_TRACK_NAME)]);
  const scenes: StoryScene[] = story.scenes ?? [];
  required(scenes[0], entry, 'scenes');
  const timelines: Timeline[] = await Promise.all(scenes.map((scene) => loadPiece(scene.timeline)));
  return {
    title,
    scenes,
    timelines: Object.fromEntries(scenes.map((scene, position) => [scene.id, timelines[position]])),
    texts,
    videoAddresses: videoAddressesIn(blobs, scenes, timelines),
  };
};
