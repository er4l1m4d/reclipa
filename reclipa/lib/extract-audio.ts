import { encodeWAV } from "./wav-encoder";

export async function extractAudio(file: File): Promise<Blob> {
  const arrayBuffer = await file.arrayBuffer();
  const audioContext = new AudioContext();
  try {
    const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
    return encodeWAV(audioBuffer);
  } finally {
    await audioContext.close();
  }
}
