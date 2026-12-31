import { getFFmpeg } from "./ffmpeg";
import { fetchFile } from "@ffmpeg/util";

export async function extractAudioWithFFmpeg(file: File): Promise<Blob> {
  const ffmpeg = await getFFmpeg();

  await ffmpeg.writeFile("input", await fetchFile(file));

  await ffmpeg.exec([
    "-i", "input",
    "-vn",
    "-ar", "16000",
    "-ac", "1",
    "-b:a", "32k",
    "output.mp3",
  ]);

  const data = await ffmpeg.readFile("output.mp3");
  const raw = data as Uint8Array;
  const copied = Uint8Array.from(raw);

  await ffmpeg.deleteFile("input");
  await ffmpeg.deleteFile("output.mp3");

  return new Blob([copied.buffer], { type: "audio/mp3" });
}
