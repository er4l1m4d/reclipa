import type { PaddedClip } from "@/types";

// 29.97fps → frames
function secondsToTC(seconds: number): string {
  const totalFrames = Math.round(seconds * 29.97);
  const f = totalFrames % 30;
  const totalSeconds = Math.floor(totalFrames / 30);
  const s = totalSeconds % 60;
  const totalMinutes = Math.floor(totalSeconds / 60);
  const m = totalMinutes % 60;
  const h = Math.floor(totalMinutes / 60);

  return (
    String(h).padStart(2, "0") +
    ":" +
    String(m).padStart(2, "0") +
    ":" +
    String(s).padStart(2, "0") +
    ":" +
    String(f).padStart(2, "0")
  );
}

function reelName(fileName: string): string {
  const base = fileName.replace(/\.[^.]+$/, "");
  return base.slice(0, 8).toUpperCase();
}

export function generateEDL(clips: PaddedClip[], videoFileName: string): void {
  const lines: string[] = [];
  lines.push(`TITLE: Reclipa Export`);
  lines.push("");

  clips.forEach((clip, i) => {
    const idx = String(i + 1).padStart(3, "0");
    const reel = reelName(videoFileName);
    const srcIn = secondsToTC(clip.start);
    const srcOut = secondsToTC(clip.end);
    const recIn = secondsToTC(clip.start);
    const recOut = secondsToTC(clip.end);

    lines.push(`${idx}  001  V  C  ${srcIn} ${srcOut} ${recIn} ${recOut}`);
    lines.push(`* FROM CLIP NAME: ${clip.title}`);
    lines.push("");
  });

  const content = lines.join("\n");
  const blob = new Blob([content], { type: "text/edl" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "reclipa-export.edl";
  a.click();
  URL.revokeObjectURL(url);
}
