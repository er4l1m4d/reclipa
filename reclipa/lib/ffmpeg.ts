import { FFmpeg } from "@ffmpeg/ffmpeg";
import { toBlobURL } from "@ffmpeg/util";

export type FFmpegStatus = "idle" | "loading" | "ready" | "error";

let instance: FFmpeg | null = null;
let loadPromise: Promise<FFmpeg> | null = null;
let currentStatus: FFmpegStatus = "idle";
let currentError: string | null = null;

const CORE_VERSION = "0.12.6";
const BASE_URL = `https://unpkg.com/@ffmpeg/core@${CORE_VERSION}/dist/umd`;

export function getFFmpegStatus(): { status: FFmpegStatus; error: string | null } {
  return { status: currentStatus, error: currentError };
}

export async function getFFmpeg(): Promise<FFmpeg> {
  if (instance) return instance;

  if (loadPromise) return loadPromise;

  currentStatus = "loading";
  currentError = null;

  loadPromise = (async () => {
    try {
      const ffmpeg = new FFmpeg();

      await ffmpeg.load({
        coreURL: await toBlobURL(`${BASE_URL}/ffmpeg-core.js`, "text/javascript"),
        wasmURL: await toBlobURL(`${BASE_URL}/ffmpeg-core.wasm`, "application/wasm"),
      });

      instance = ffmpeg;
      currentStatus = "ready";
      return ffmpeg;
    } catch (err) {
      currentStatus = "error";
      currentError = err instanceof Error ? err.message : String(err);
      loadPromise = null;
      throw err;
    }
  })();

  return loadPromise;
}


