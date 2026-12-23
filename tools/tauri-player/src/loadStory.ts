// Loads what the page needs to play the story from the app-internal address (see
// protocol/v1/stories/ in ../src-tauri/src): it opens the first file of the list, then loads the
// manifest and the pieces. The types are the parts of the files that the page uses, as
// ../scripts/youstory.mjs (the manifest) and ../scripts/make-sample.mjs (the others) write them.
import type { StoryScene } from './nextSceneId.ts';

const BASE_ADDRESS = 'youstory://localhost';
const LIST_ADDRESS = `${BASE_ADDRESS}/v1/stories`;
const LIST_NAME = 'the list of stories';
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

const addressIn = (manifestAddress: string, blobs: Manifest['blobs'], name: string): string => {
  const blob = blobs[name];
  if (!blob) throw new Error(`Cannot load ${name}: ${MANIFEST_NAME} does not list it in blobs`);
  return new URL(`blob/${blob.sha256}`, manifestAddress).href;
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

const requireSceneFields = (scenes: StoryScene[], entry: string) => {
  required(scenes[0], entry, 'scenes');
  scenes.forEach((scene, position) => {
    required(scene.id, entry, `scenes[${position}].id`);
    required(scene.timeline, entry, `scenes[${position}].timeline`);
  });
};

const videosIn = (timeline: Timeline, name: string): string[] =>
  required(timeline.visual, name, 'visual').map((visual, position) =>
    required(visual.video, name, `visual[${position}].video`),
  );

const videoAddressesIn = (
  addressOf: (name: string) => string,
  scenes: StoryScene[],
  timelines: Timeline[],
): Record<string, string> => {
  const videos = timelines.flatMap((timeline, position) =>
    videosIn(timeline, scenes[position].timeline),
  );
  return Object.fromEntries(videos.map((video) => [video, addressOf(video)]));
};

/** Every failure is an error whose message can be shown: which piece, and what happened. */
export const loadStory = async (
  fetchAddress: typeof fetch,
  signal: AbortSignal,
): Promise<LoadedStory> => {
  const loadJson = async (name: string, address: string) =>
    parseJson(name, await fetchText(fetchAddress, signal, name, address));

  const list: { stories?: string[] } = await loadJson(LIST_NAME, LIST_ADDRESS);
  const file = required(list.stories?.[0], LIST_NAME, 'file that can be opened');
  const opened = await loadJson(file, `${LIST_ADDRESS}/${encodeURIComponent(file)}`);
  const manifestAddress = new URL(required(opened.manifest, file, 'manifest'), BASE_ADDRESS).href;
  const manifest: Manifest = await loadJson(MANIFEST_NAME, manifestAddress);
  const title = required(manifest.title?.en, MANIFEST_NAME, 'title.en');
  const entry = required(manifest.entry, MANIFEST_NAME, 'entry');
  const blobs = required(manifest.blobs, MANIFEST_NAME, 'blobs');
  const addressOf = (name: string) => addressIn(manifestAddress, blobs, name);
  const loadPiece = async (name: string) => loadJson(name, addressOf(name));

  const [story, texts] = await Promise.all([loadPiece(entry), loadPiece(TEXT_TRACK_NAME)]);
  const scenes: StoryScene[] = story.scenes ?? [];
  requireSceneFields(scenes, entry);
  const timelines: Timeline[] = await Promise.all(scenes.map((scene) => loadPiece(scene.timeline)));
  return {
    title,
    scenes,
    timelines: Object.fromEntries(scenes.map((scene, position) => [scene.id, timelines[position]])),
    texts,
    videoAddresses: videoAddressesIn(addressOf, scenes, timelines),
  };
};
