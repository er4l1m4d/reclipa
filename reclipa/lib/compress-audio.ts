import { encodeWAV } from "./wav-encoder";

function resampleBuffer(
  buffer: Float32Array,
  sourceRate: number,
  targetRate: number
): Float32Array {
  if (sourceRate === targetRate) return buffer;
  const ratio = sourceRate / targetRate;
  const newLength = Math.round(buffer.length / ratio);
  const result = new Float32Array(newLength);
  for (let i = 0; i < newLength; i++) {
    const srcIdx = i * ratio;
    const idx = Math.floor(srcIdx);
    const frac = srcIdx - idx;
    result[i] =
      idx + 1 < buffer.length
        ? buffer[idx] * (1 - frac) + buffer[idx + 1] * frac
        : buffer[idx];
  }
  return result;
}

function mixToMono(channels: Float32Array[]): Float32Array {
  if (channels.length === 1) return channels[0];
  const len = channels[0].length;
  const mono = new Float32Array(len);
  for (let i = 0; i < len; i++) {
    let sum = 0;
    for (let ch = 0; ch < channels.length; ch++) {
      sum += channels[ch][i];
    }
    mono[i] = sum / channels.length;
  }
  return mono;
}

export interface CompressionOptions {
  targetSampleRate?: number;
  mono?: boolean;
}

export async function compressAudio(
  file: File,
  options?: CompressionOptions
): Promise<Blob> {
  const targetRate = options?.targetSampleRate ?? 16000;
  const toMono = options?.mono ?? true;

  const arrayBuffer = await file.arrayBuffer();
  const audioContext = new AudioContext();
  try {
    const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);

    const channels: Float32Array[] = [];
    for (let i = 0; i < audioBuffer.numberOfChannels; i++) {
      const chData = audioBuffer.getChannelData(i);
      channels.push(
        audioBuffer.sampleRate !== targetRate
          ? resampleBuffer(chData, audioBuffer.sampleRate, targetRate)
          : chData
      );
    }

    const finalChannels: Float32Array<ArrayBuffer>[] = toMono
      ? [Float32Array.from(mixToMono(channels))]
      : channels as Float32Array<ArrayBuffer>[];
    const numSamples = finalChannels[0].length;
    const monoBuffer = new AudioBuffer({
      length: numSamples,
      numberOfChannels: 1,
      sampleRate: targetRate,
    });
    monoBuffer.copyToChannel(finalChannels[0], 0);

    return encodeWAV(monoBuffer);
  } finally {
    await audioContext.close();
  }
}
