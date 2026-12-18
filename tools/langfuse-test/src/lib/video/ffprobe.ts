import { execFile } from "node:child_process";
import { promisify } from "node:util";

/** What ffprobe measured in a file: whether it has a video stream, its duration and the stream's size. */
export type VideoProbe = { hasVideo: boolean; durationSeconds?: number; width?: number; height?: number };
/** Runs ffprobe with these arguments and gives its stdout; injected in tests, where ffprobe may be missing. */
export type ProbeRunner = (args: string[]) => Promise<string>;

const FFPROBE = "ffprobe";
/** A probe of a small local file takes well under a second; this stops a hung one. */
const FFPROBE_TIMEOUT_MS = 10_000;
const PROBE_ARGS = ["-v", "error", "-show_entries", "stream=codec_type,width,height,duration:format=duration", "-of", "json"];

/** ffprobe itself, without a shell (arguments as a list), with the timeout. */
export const runFfprobe: ProbeRunner = async (args) => (await promisify(execFile)(FFPROBE, args, { timeout: FFPROBE_TIMEOUT_MS })).stdout;

/** gemini-video needs ffprobe: checked before the first model call. */
export async function requireFfprobe(run: ProbeRunner = runFfprobe): Promise<void> {
  try {
    await run(["-version"]);
  } catch {
    throw new Error(`${FFPROBE} could not be run. gemini-video checks each saved video with it: install ffmpeg, which ships ${FFPROBE}, and put it on the PATH`);
  }
}

/** Measures one file. Throws when ffprobe fails, times out or prints something that is not its JSON. */
export async function probeVideo(path: string, run: ProbeRunner = runFfprobe): Promise<VideoProbe> {
  return parseProbe(await run([...PROBE_ARGS, path]));
}

type ProbeJson = { streams?: { codec_type?: string; width?: number; height?: number; duration?: string }[]; format?: { duration?: string } };

/** ffprobe's JSON, parsed once into VideoProbe. The duration is the video stream's, else the container's. */
export function parseProbe(stdout: string): VideoProbe {
  let json: ProbeJson;
  try {
    json = JSON.parse(stdout) as ProbeJson;
  } catch {
    throw new Error("unreadable ffprobe output");
  }
  if (typeof json !== "object" || json === null) throw new Error("unreadable ffprobe output");
  const video = json.streams?.find((stream) => stream.codec_type === "video");
  const seconds = (value?: string) => (Number.isFinite(Number.parseFloat(value ?? "")) ? Number.parseFloat(value ?? "") : undefined);
  return { hasVideo: !!video, durationSeconds: seconds(video?.duration) ?? seconds(json.format?.duration), width: video?.width, height: video?.height };
}
