import { startObservation } from "@langfuse/tracing";
import { probeVideo, runFfprobe, type ProbeRunner, type VideoProbe } from "./ffprobe.js";

/** What was asked of the video model, as in the settings: e.g. "360p" and "5s". */
export type RequestedVideo = { resolution: string; duration: string };
/** The file check: what ffprobe measured, what was requested, and why it failed (empty when it passed). */
export type FileCheck = { passed: boolean; requested: RequestedVideo; measured?: VideoProbe; failures: string[] };

/** The measured duration may differ from the requested one by this much (containers round frame timing). */
export const DURATION_TOLERANCE_SECONDS = 0.5;
const RESOLUTION = /^(\d+)p$/;
const DURATION = /^(\d+(?:\.\d+)?)s$/;
const MATCHED_NUMBER = 1;

/** Measured against requested. "<N>p" means the shorter side is N pixels: 640x360 and 360x640 are both 360p. */
export function compareVideo(probe: VideoProbe, requested: RequestedVideo): string[] {
  if (!probe.hasVideo) return ["no video stream"];
  const shortSide = Number(RESOLUTION.exec(requested.resolution)?.[MATCHED_NUMBER] ?? Number.NaN);
  const seconds = Number(DURATION.exec(requested.duration)?.[MATCHED_NUMBER] ?? Number.NaN);
  const failures: string[] = [];
  if (Number.isNaN(shortSide)) failures.push(`requested resolution "${requested.resolution}" not understood`);
  else if (probe.width === undefined || probe.height === undefined) failures.push("no width and height");
  else if (Math.min(probe.width, probe.height) !== shortSide) failures.push(`${probe.width}x${probe.height} is not ${requested.resolution}`);
  if (Number.isNaN(seconds)) failures.push(`requested duration "${requested.duration}" not understood`);
  else if (probe.durationSeconds === undefined) failures.push("no duration");
  else if (Math.abs(probe.durationSeconds - seconds) > DURATION_TOLERANCE_SECONDS) failures.push(`${probe.durationSeconds}s is not ${requested.duration} (±${DURATION_TOLERANCE_SECONDS}s)`);
  return failures;
}

/** Probes and compares one saved file. Never throws: a probe that fails is a failed check. */
export async function checkVideoFile(path: string, requested: RequestedVideo, run: ProbeRunner = runFfprobe): Promise<FileCheck> {
  try {
    const measured = await probeVideo(path, run);
    const failures = compareVideo(measured, requested);
    return { passed: !failures.length, requested, measured, failures };
  } catch (error) {
    return { passed: false, requested, failures: [`ffprobe failed: ${probeError(error)}`] };
  }
}

/** Why the probe failed, in a few words: a timeout, ffprobe's last stderr line, or the error message. */
function probeError(error: unknown): string {
  const { killed, stderr, message } = error as { killed?: boolean; stderr?: string; message?: string };
  if (killed) return "timed out";
  return stderr?.trim().split("\n").pop() || message?.split("\n")[0] || String(error);
}

/** The one printed line: measured, requested, pass or fail with the reasons. */
export function fileCheckLine({ passed, requested, measured, failures }: FileCheck): string {
  const size = measured?.width === undefined ? "no size" : `${measured.width}x${measured.height}`;
  const seconds = measured?.durationSeconds === undefined ? "no duration" : `${measured.durationSeconds}s`;
  const shown = measured ? `${measured.hasVideo ? "video" : "no video"}, ${size}, ${seconds}` : "nothing";
  return `file check: ${passed ? "pass" : `fail (${failures.join("; ")})`} | measured ${shown} | requested ${requested.resolution}, ${requested.duration}`;
}

/** The check in the trace (its own span after render-video, with the same values) and its printed line. */
export function recordFileCheck(check: FileCheck): void {
  console.log(fileCheckLine(check));
  startObservation("check-video-file", { input: check.requested, output: check, level: check.passed ? "DEFAULT" : "WARNING" }).end();
}
