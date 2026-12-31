"use client";

import { useState, useCallback } from "react";
import { MAX_UPLOAD_BYTES, SIZE_WARNING_BYTES, VIDEO_TYPES, AUDIO_TYPES } from "@/lib/constants";
import { extractAudio } from "@/lib/extract-audio";
import { extractAudioWithFFmpeg } from "@/lib/extract-audio-with-ffmpeg";
import { getFFmpeg, getFFmpegStatus } from "@/lib/ffmpeg";
import { compressAudio } from "@/lib/compress-audio";
import { filterHallucinatedSegments } from "@/lib/filter-hallucinations";
import type { TranscriptSegment, WordTiming, Stage } from "@/types";

interface UploadPipelineOptions {
  setStage: (s: Stage) => void;
  setStatus: (s: string) => void;
  setErrorMessage: (s: string) => void;
}

export function useUploadPipeline({ setStage, setStatus, setErrorMessage }: UploadPipelineOptions) {
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [fileName, setFileName] = useState("");
  const [showSizeWarning, setShowSizeWarning] = useState(false);
  const [showCompressDialog, setShowCompressDialog] = useState(false);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [pendingBlob, setPendingBlob] = useState<Blob | null>(null);
  const [isCompressing, setIsCompressing] = useState(false);
  const [compressProgress, setCompressProgress] = useState("");
  const [mediaUrl, setMediaUrl] = useState("");
  const [isFetchingUrl, setIsFetchingUrl] = useState(false);
  const [fetchUrlError, setFetchUrlError] = useState("");
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [ffmpegLoaded, setFfmpegLoaded] = useState(false);
  const [ffmpegFailed, setFfmpegFailed] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [transcript, setTranscript] = useState<TranscriptSegment[]>([]);
  const [words, setWords] = useState<WordTiming[]>([]);

  const transcribeAudio = useCallback(async (blob: Blob) => {
    setStage("transcribing"); setStatus("Transcribing…");
    try {
      const formData = new FormData();
      formData.append("file", blob, "audio.wav");
      const res = await fetch("/api/transcribe", { method: "POST", body: formData });
      if (res.status === 429) { setStage("error"); setStatus("Rate limit hit — wait 30 seconds."); setErrorMessage("Groq rate limit exceeded."); return; }
      if (!res.ok) { const data = await res.json().catch(() => null); setStage("error"); setStatus(`Transcription failed: ${data?.error || res.statusText}`); setErrorMessage(data?.error || "Transcription failed"); return; }
      const payload = await res.json();
      const raw: TranscriptSegment[] = Array.isArray(payload) ? payload : payload.segments ?? [];
      setTranscript(filterHallucinatedSegments(raw));
      setWords(Array.isArray(payload) ? [] : payload.words ?? []);
      setStage("ready"); setStatus("Transcript ready.");
    } catch (err) { const m = err instanceof Error ? err.message : String(err); setStage("error"); setStatus(`Failed: ${m}`); setErrorMessage(m); }
  }, [setStage, setStatus, setErrorMessage]);

  const processFile = useCallback(async (file: File) => {
    setFileName(file.name); setShowSizeWarning(file.size > SIZE_WARNING_BYTES);
    setTranscript([]);
    const isAudio = AUDIO_TYPES.includes(file.type);
    const isVideo = VIDEO_TYPES.includes(file.type);
    if (!isAudio && !isVideo) { setStage("error"); setStatus("Unsupported file type."); setErrorMessage("Use .mp4, .mov, .mkv, .webm, .avi, .mp3, or .wav."); return; }
    try {
      let blob: Blob;
      if (isAudio) {
        setVideoFile(null);
        blob = file;
      } else {
        setVideoFile(file);
        setStage("extracting"); setStatus("Extracting audio…");
        let ffmpegOk = getFFmpegStatus().status === "ready";
        if (!ffmpegOk) {
          try {
            await getFFmpeg();
            ffmpegOk = true;
            setFfmpegLoaded(true);
          } catch {
            setFfmpegFailed(true);
          }
        } else {
          setFfmpegLoaded(true);
        }
        if (ffmpegOk) {
          try {
            blob = await extractAudioWithFFmpeg(file);
          } catch {
            setFfmpegFailed(true);
            blob = await extractAudio(file);
          }
        } else {
          blob = await extractAudio(file);
        }
      }
      setAudioBlob(blob);
      if (blob.size > MAX_UPLOAD_BYTES) {
        setPendingFile(file);
        setPendingBlob(blob);
        setShowCompressDialog(true);
        setStage("idle"); setStatus("Audio ready — needs compression.");
      } else {
        setStatus("Audio ready."); await transcribeAudio(blob);
      }
    } catch (err) { const m = err instanceof Error ? err.message : String(err); setStage("error"); setStatus(`Failed: ${m}`); setErrorMessage(m); }
  }, [transcribeAudio, setStage, setStatus, setErrorMessage]);

  const fetchFromUrl = useCallback(async () => {
    const trimmed = mediaUrl.trim();
    if (!trimmed) return;
    setIsFetchingUrl(true);
    setFetchUrlError("");
    setFileName(trimmed.split("/").pop() || "linked-media");
    setTranscript([]);
    setStage("extracting"); setStatus("Fetching media from link…");
    try {
      const isYouTube = /(?:youtube\.com\/watch|youtu\.be\/|youtube\.com\/shorts\/)/.test(trimmed);
      const vm = process.env.NEXT_PUBLIC_VM_URL;
      let blob: Blob;
      let headerName: string | null = null;
      if (isYouTube && vm) {
        const vmRes = await fetch(`${vm}/fetch`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url: trimmed }),
        });
        if (!vmRes.ok) {
          const detail = await vmRes.text().catch(() => "");
          throw new Error(`YouTube import failed: ${detail.slice(0, 200) || vmRes.status}`);
        }
        const info = await vmRes.json();
        const media = await fetch(`${vm}${info.url}`);
        if (!media.ok) throw new Error(`YouTube download failed (${media.status})`);
        blob = await media.blob();
        headerName = info.name;
      } else {
        const res = await fetch("/api/fetch-media", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url: trimmed }),
        });
        if (!res.ok) {
          const data = await res.json().catch(() => null);
          throw new Error(data?.error || `Fetch failed (${res.status})`);
        }
        blob = await res.blob();
        headerName = res.headers.get("X-Filename");
      }
      if (headerName) setFileName(headerName);
      setAudioBlob(blob);
      if (blob.size > MAX_UPLOAD_BYTES) {
        setPendingFile(null);
        setPendingBlob(blob);
        setShowCompressDialog(true);
        setStage("idle"); setStatus("Audio ready — needs compression.");
      } else {
        setStatus("Audio ready."); await transcribeAudio(blob);
      }
    } catch (err) {
      const m = err instanceof Error ? err.message : String(err);
      setFetchUrlError(m);
      setStage("error"); setStatus(`Failed: ${m}`); setErrorMessage(m);
    } finally {
      setIsFetchingUrl(false);
    }
  }, [mediaUrl, transcribeAudio, setStage, setStatus, setErrorMessage]);

  const compressAndTranscribe = useCallback(async () => {
    if (!pendingBlob) return;
    setIsCompressing(true);
    setCompressProgress("Resampling to 16 kHz mono…");
    try {
      const compressed = await compressAudio(pendingBlob instanceof File ? pendingBlob : new File([pendingBlob], fileName), { targetSampleRate: 16000, mono: true });
      setAudioBlob(compressed);
      setShowCompressDialog(false);
      setPendingFile(null);
      setPendingBlob(null);
      setIsCompressing(false);
      setCompressProgress("");
      setStatus(`Compressed to ${(compressed.size / 1024 / 1024).toFixed(1)} MB — transcribing…`);
      await transcribeAudio(compressed);
    } catch (err) {
      const m = err instanceof Error ? err.message : String(err);
      setIsCompressing(false);
      setCompressProgress("");
      setStage("error");
      setStatus(`Compression failed: ${m}`);
      setErrorMessage(m);
    }
  }, [pendingBlob, fileName, transcribeAudio, setStage, setStatus, setErrorMessage]);

  const skipCompression = useCallback(async () => {
    if (!pendingBlob) return;
    setShowCompressDialog(false);
    setPendingFile(null);
    setPendingBlob(null);
    setStatus("Transcribing original audio…");
    await transcribeAudio(pendingBlob);
  }, [pendingBlob, transcribeAudio, setStatus]);

  const reset = useCallback(() => {
    setAudioBlob(null); setFileName(""); setVideoFile(null);
    setShowSizeWarning(false); setTranscript([]);
    setShowCompressDialog(false); setPendingFile(null); setPendingBlob(null);
    setIsCompressing(false); setCompressProgress("");
    setMediaUrl(""); setIsFetchingUrl(false); setFetchUrlError("");
    setIsDragging(false);
    setFfmpegLoaded(false); setFfmpegFailed(false);
  }, []);

  return {
    audioBlob, fileName, videoFile, showSizeWarning,
    showCompressDialog, pendingFile, pendingBlob, isCompressing, compressProgress,
    mediaUrl, setMediaUrl, isFetchingUrl, fetchUrlError,
    ffmpegLoaded, ffmpegFailed, isDragging, setIsDragging,
    transcript, words,
    processFile, fetchFromUrl, compressAndTranscribe, skipCompression,
    setShowCompressDialog, setPendingFile, setPendingBlob,
    reset,
  };
}
