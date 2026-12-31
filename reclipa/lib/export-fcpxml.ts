import type { PaddedClip } from "@/types";

// 29.97fps → 30000/1001
const FPS_NUM = 30000;
const FPS_DEN = 1001;

function secondsToRational(seconds: number): string {
  const frames = Math.round(seconds * FPS_NUM / FPS_DEN);
  return `${frames * FPS_DEN}/${FPS_NUM}`;
}

export function generateFCPXML(clips: PaddedClip[], videoFileName: string): void {
  const clipElements = clips
    .map(
      (clip) => {
        const start = secondsToRational(clip.start);
        const duration = secondsToRational(clip.end - clip.start);
        return `      <asset-clip name="${clip.title.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")}" offset="0s" start="${start}" duration="${duration}" />`;
      }
    )
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE fcpxml>
<fcpxml version="1.11">
  <resources>
    <asset id="media-1" name="${videoFileName.replace(/\.[^.]+$/, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")}" src="file://localhost/media/${videoFileName.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")}" />
  </resources>
  <library>
    <event name="Reclipa Export">
      <project name="Reclipa Export">
        <sequence>
          <spine>
            <asset-clip ref="media-1" name="${videoFileName.replace(/\.[^.]+$/, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")}">
${clipElements}
            </asset-clip>
          </spine>
        </sequence>
      </project>
    </event>
  </library>
</fcpxml>`;

  const blob = new Blob([xml], { type: "application/xml" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "reclipa-export.fcpxml";
  a.click();
  URL.revokeObjectURL(url);
}
