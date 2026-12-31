import { getFFmpeg } from "./ffmpeg";
import { fetchFile } from "@ffmpeg/util";
import type { PaddedClip } from "@/types";

export interface RenderProgress {
  current: number;
  total: number;
  title: string;
}

export interface RenderedClip {
  blob: Blob;
  title: string;
}

export async function renderClips(
  videoFile: File,
  clips: PaddedClip[],
  onProgress?: (progress: RenderProgress) => void
): Promise<RenderedClip[]> {
  const ffmpeg = await getFFmpeg();

  await ffmpeg.writeFile("source", await fetchFile(videoFile));

  const results: RenderedClip[] = [];

  for (let i = 0; i < clips.length; i++) {
    const clip = clips[i];
    const duration = clip.end - clip.start;
    const safeTitle = clip.title.replace(/[^a-zA-Z0-9_-]/g, "_");
    const outputName = `clip_${i}.mp4`;

    onProgress?.({ current: i + 1, total: clips.length, title: clip.title });

    try {
      await ffmpeg.exec([
        "-ss", String(clip.start),
        "-i", "source",
        "-t", String(duration),
        "-c", "copy",
        outputName,
      ]);
    } catch {
      await ffmpeg.exec([
        "-ss", String(clip.start),
        "-i", "source",
        "-t", String(duration),
        "-c:v", "libx264",
        "-preset", "ultrafast",
        "-c:a", "aac",
        outputName,
      ]);
    }

    const raw = await ffmpeg.readFile(outputName);
    const uint8 = raw as Uint8Array;
    const copied = Uint8Array.from(uint8);

    results.push({
      blob: new Blob([copied.buffer], { type: "video/mp4" }),
      title: safeTitle,
    });

    await ffmpeg.deleteFile(outputName);
  }

  await ffmpeg.deleteFile("source");

  return results;
}
