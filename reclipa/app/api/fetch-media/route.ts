import { NextResponse } from "next/server";
import { validateUrl, FETCH_TIMEOUT_MS } from "@/lib/url-validation";
import { userSafeError } from "@/lib/api-errors";

export const runtime = "nodejs";
export const maxDuration = 120;

function extractGoogleDriveId(url: string): string | null {
  const patterns = [
    /drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/,
    /drive\.google\.com\/open\?id=([a-zA-Z0-9_-]+)/,
    /drive\.google\.com\/uc\?id=([a-zA-Z0-9_-]+)/,
  ];
  for (const p of patterns) {
    const m = url.match(p);
    if (m) return m[1];
  }
  return null;
}

function isYouTubeUrl(url: string): boolean {
  return /(?:youtube\.com\/watch|youtu\.be\/|youtube\.com\/shorts\/)/.test(url);
}

function isVimeoUrl(url: string): boolean {
  return /^(https?:\/\/)(www\.)?vimeo\.com\//.test(url);
}

function isTikTokUrl(url: string): boolean {
  return /^(https?:\/\/)(www\.|vm\.)?tiktok\.com\//.test(url);
}

function extractVimeoId(url: string): string | null {
  const m = url.match(/(?:vimeo\.com\/)(?:video\/)?(\d{7,})/);
  return m ? m[1] : null;
}

function extractTikTokId(url: string): string | null {
  // Canonical short-form video id: the final numeric segment of a /<id> path,
  // or the value of ?/msg_id. Covers tiktok.com/@user/video/<id> and vm.tiktok.com/<id>.
  let m = url.match(/\/video\/(\d{15,})/);
  if (!m) m = url.match(/\/(\d{15,})/);
  if (!m) m = url.match(/[?&#](?:msg_id|video_id|id)=(\d{15,})/);
  return m ? m[1] : null;
}

// Scrapes the first direct .mp4 URL from an HTML page. TikTok and Vimeo both
// embed playable mp4 links in their page HTML; this is the dependency-free
// path that needs no scraper library.
function extractFirstMp4(html: string): string | null {
  const urls = html.match(/https?:\/\/[^"'\s<>]+\.mp4[^"'\s<>]*/gi);
  if (!urls || urls.length === 0) return null;
  return urls[0];
}

async function fetchGoogleDrive(url: string): Promise<{ stream: ReadableStream; filename: string }> {
  const fileId = extractGoogleDriveId(url);
  if (!fileId) throw new Error("Could not extract Google Drive file ID");

  const downloadUrl = `https://drive.google.com/uc?export=download&id=${fileId}`;

  const res = await fetch(downloadUrl, { redirect: "follow", signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
  if (!res.ok) throw new Error(`Google Drive download failed (${res.status})`);

  const contentType = res.headers.get("content-type") || "";
  if (contentType.includes("text/html")) {
    throw new Error("Google Drive returned an HTML page instead of the file. The file may be too large for direct download or the sharing settings may need updating.");
  }

  let filename = "drive-video.mp4";
  const cd = res.headers.get("content-disposition");
  if (cd) {
    const m = cd.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
    if (m) filename = m[1].replace(/['"]/g, "");
  }

  if (!res.body) throw new Error("No response body from Google Drive");

  return { stream: res.body, filename };
}

async function fetchYouTube(url: string): Promise<{ stream: ReadableStream; filename: string }> {
  const { getVideoInfo, filterFormats } = await import("untube");

  const videoId = extractYouTubeId(url);
  if (!videoId) throw new Error("Could not extract YouTube video ID");

  const info = await getVideoInfo(videoId);
  if (!info || !info.formats || info.formats.length === 0) {
    throw new Error("Could not get video info from YouTube");
  }

  const audioFormats = filterFormats(info.formats, "audioonly");
  if (audioFormats.length === 0) throw new Error("No audio formats available");

  const best = audioFormats.sort((a, b) => (b.abr || 0) - (a.abr || 0))[0];
  if (!best.url) throw new Error("No download URL for audio format");

  const res = await fetch(best.url, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
  if (!res.ok) throw new Error(`YouTube download failed (${res.status})`);
  if (!res.body) throw new Error("No response body from YouTube");

  const filename = `youtube-audio.${best.ext || "m4a"}`;
  return { stream: res.body, filename };
}

function extractYouTubeId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/,
  ];
  for (const p of patterns) {
    const m = url.match(p);
    if (m) return m[1];
  }
  return null;
}

async function fetchScrapedMediaPage(
  url: string,
  label: string
): Promise<{ html: string }> {
  const res = await fetch(url, { redirect: "follow", signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
  if (!res.ok) throw new Error(`${label} page fetch failed (${res.status})`);
  const html = await res.text();
  if (!html) throw new Error(`${label} returned an empty page`);
  return { html };
}

async function fetchVimeo(url: string): Promise<{ stream: ReadableStream; filename: string }> {
  const videoId = extractVimeoId(url);
  if (!videoId) throw new Error("Could not extract Vimeo video ID");

  // The embed page contains the player config / progressive download URLs.
  const { html } = await fetchScrapedMediaPage(
    `https://player.vimeo.com/video/${videoId}`,
    "Vimeo"
  );

  const mediaUrl = extractFirstMp4(html);
  if (!mediaUrl) throw new Error("No playable video found on this Vimeo page");

  const validation = validateUrl(mediaUrl);
  if (!validation.ok) throw new Error(`Vimeo media URL rejected: ${validation.error}`);

  return fetchGeneric(mediaUrl, `vimeo-${videoId}.mp4`);
}

async function fetchTikTok(url: string): Promise<{ stream: ReadableStream; filename: string }> {
  const videoId = extractTikTokId(url);
  if (!videoId) throw new Error("Could not extract TikTok video ID");

  // TikTok's mobile/desktop page HTML embeds the playable .mp4 download URL.
  const { html } = await fetchScrapedMediaPage(
    `https://www.tiktok.com/@clipmatic/video/${videoId}`,
    "TikTok"
  );

  const mediaUrl = extractFirstMp4(html);
  if (!mediaUrl) throw new Error("No playable video found on this TikTok page");

  const validation = validateUrl(mediaUrl);
  if (!validation.ok) throw new Error(`TikTok media URL rejected: ${validation.error}`);

  return fetchGeneric(mediaUrl, `tiktok-${videoId}.mp4`);
}

async function fetchGeneric(
  url: string,
  explicitFilename?: string
): Promise<{ stream: ReadableStream; filename: string }> {
  const res = await fetch(url, { redirect: "follow", signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
  if (!res.ok) throw new Error(`Fetch failed (${res.status})`);
  if (!res.body) throw new Error("No response body");

  const contentType = res.headers.get("content-type") || "";
  let filename = "media.mp4";

  const cd = res.headers.get("content-disposition");
  if (cd) {
    const m = cd.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
    if (m) filename = m[1].replace(/['"]/g, "");
  } else if (explicitFilename) {
    // Platform fetchers pass a deterministic name (e.g. vimeo-<id>.mp4).
    filename = explicitFilename;
  } else if (contentType.includes("video")) {
    if (contentType.includes("mp4")) filename = "video.mp4";
    else if (contentType.includes("webm")) filename = "video.webm";
    else filename = "video.mp4";
  } else if (contentType.includes("audio")) {
    if (contentType.includes("mp3")) filename = "audio.mp3";
    else if (contentType.includes("wav")) filename = "audio.wav";
    else filename = "audio.m4a";
  }

  return { stream: res.body, filename };
}

export async function POST(request: Request) {
  try {
    const { url } = await request.json();

    if (!url || typeof url !== "string") {
      return NextResponse.json({ error: "Missing or invalid URL." }, { status: 400 });
    }

    const validation = validateUrl(url);
    if (!validation.ok) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    let result: { stream: ReadableStream; filename: string };

    if (extractGoogleDriveId(url)) {
      result = await fetchGoogleDrive(url);
    } else if (isYouTubeUrl(url)) {
      result = await fetchYouTube(url);
    } else if (isVimeoUrl(url)) {
      result = await fetchVimeo(url);
    } else if (isTikTokUrl(url)) {
      result = await fetchTikTok(url);
    } else if (url.startsWith("http://") || url.startsWith("https://")) {
      result = await fetchGeneric(url);
    } else {
      return NextResponse.json(
        { error: "Unsupported URL. Paste a Google Drive, YouTube, Vimeo, TikTok, or direct video link." },
        { status: 400 }
      );
    }

    return new Response(result.stream, {
      headers: {
        "Content-Type": "application/octet-stream",
        "Content-Disposition": `attachment; filename="${result.filename}"`,
        "X-Filename": result.filename,
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: userSafeError(err, "Failed to fetch media.") },
      { status: 500 }
    );
  }
}
