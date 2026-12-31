import type { PaddedClip } from "@/types";

function secondsToSRT(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  const ms = Math.round((seconds % 1) * 1000);
  return (
    String(h).padStart(2, "0") +
    ":" +
    String(m).padStart(2, "0") +
    ":" +
    String(s).padStart(2, "0") +
    "," +
    String(ms).padStart(3, "0")
  );
}

export function generateSRT(clips: PaddedClip[]): void {
  const lines: string[] = [];

  clips.forEach((clip, i) => {
    lines.push(String(i + 1));
    lines.push(`${secondsToSRT(clip.start)} --> ${secondsToSRT(clip.end)}`);
    lines.push(`✂ [CLIP START] Score: ${clip.title}`);
    lines.push("");
  });

  const content = lines.join("\n");
  const blob = new Blob([content], { type: "text/srt" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "reclipa-export.srt";
  a.click();
  URL.revokeObjectURL(url);
}
