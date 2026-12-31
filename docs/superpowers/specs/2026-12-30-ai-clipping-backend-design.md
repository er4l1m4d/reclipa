# AI Clipping Backend — Design Spec

**Date:** 2026-12-30
**Status:** Draft for review

## Goal

A personal clipping tool: drop a long talking-head video in a simple web app, get back
vertical 9:16 clips with burned-in word-level captions in a style that is learned by
measuring reference clips (yours or other creators'), all rendered on an Altare VM in
the background.

## Decisions already made (from the interview)

| Question | Answer |
|---|---|
| Frontend | Fork Clipmatic, strip Privy auth + Neon credits → single-user app |
| VM role | Render + reframe + captions + style extraction (transcription/scoring stay on Groq) |
| Style input | Uploaded reference clips **and** pasted links, in one References tab |
| Style output | `style.json` + `STYLE-GUIDE.md` **and** caption/motion templates |
| First milestone | All three, broken into phases |
| VM access | User pastes the Altare VM link/SSH in chat |

## Architecture

```
Browser (Next.js fork of Clipmatic)
  ├─ Upload / link ──► Groq whisper-large-v3 (word timestamps) ──► transcript
  ├─ Find clips ─────► Groq LLM scoring (existing /api/grade-clips)
  ├─ References tab ─► VM  POST /style/extract  ──► style.json + STYLE-GUIDE.md
  └─ Render clips ───► VM  POST /render        ──► 9:16 MP4s (face-tracked, ASS captions)
```

- **Frontend:** Clipmatic without auth/credits/DB. Profile (rules + angle + active style)
  stored in `localStorage`.
- **VM:** FastAPI service + ffmpeg + OpenCV (face track) + librosa (beat/SFX) exposed on
  a port. Jobs are async with a job id and progress polling.
- **Transcription:** Groq `whisper-large-v3` with `timestamp_granularities[]=word` so
  captions land on word timing. Extend `app/api/transcribe/route.ts` to return `words`.
- **Captions:** generated as an ASS subtitle file with `\k` karaoke timings and burned
  in by ffmpeg — lighter and more reliable on a headless 4-CPU VM than a Remotion/Chrome
  render pipeline.
- **Reframe:** OpenCV face detection sampled every 0.5 s → smoothed center point →
  crop window at 9:16 keeping the face in the upper third.

## VM API

| Endpoint | Body | Returns |
|---|---|---|
| `POST /render` | `{source, clips:[{start,end,title}], words, style}` | `{job_id}` |
| `GET /jobs/{job_id}` | — | `{status, progress, outputs:[{title,url}]}` |
| `POST /style/extract` | `{source, name}` | `{style_id, style, guide}` |
| `GET /styles` | — | `[{id,name,style}]` |
| `POST /styles/{id}/activate` | — | `{ok}` |
| `POST /fetch` | `{url}` | `{file_id}` (downloads YouTube/Drive/etc. to VM disk) |

`source` is either a VM-local path returned by `/fetch`, or an uploaded file id.

## style.json schema (rendering subset)

```json
{
  "version": 1,
  "name": "default",
  "colors": { "paper": "#EFE7DA", "ink": "#1F1A17", "accent": "#FFD700" },
  "captions": { "style": "bold", "font": "Montserrat", "size": 72, "weight": 800, "maxWords": 3,
                "color": "#FFFFFF", "activeColor": "#FFD700", "outline": 3, "position": 350 },
  "pace": { "speed": 1.05, "silenceMs": 400, "cutEvery": 4.5 },
  "camera": { "crop": "face", "headroom": 0.1, "zoomMax": 1.08 },
  "audio": { "loudness": -14, "musicDb": -28, "duck": 0.5 },
  "notes": ["..."]
}
```

`STYLE-GUIDE.md` carries the human-readable rules + feedback log; `style.json` carries the
numbers the renderer reads.

## Style extraction measurements

| Signal | Method | Confidence |
|---|---|---|
| Cuts per second | ffmpeg scene-change select | high |
| Face size / zoom | OpenCV face bbox over sampled frames | high |
| Beat / tempo | librosa onset + tempo | high |
| SFX hits | librosa onset peaks in high band | medium |
| Music under voice | RMS bands + VAD | medium |
| Caption block position | bright-text mask in bottom band | medium |
| Caption font/size/color | tesseract OCR on sampled frames | low — approximate |

Unknowns are filled with the default style values and flagged `"measured": false`.

## Non-goals / constraints

- No Privy, no Neon, no per-user credits — single user.
- No LoRA or model training; "style" is measurement + rules.
- 2-hour podcasts on 4 CPU / 8 GB: transcription stays on Groq; rendering a 60 s clip
  should stay under ~2 minutes.
- Altare Go machines are ephemeral; Workstations keep disk. The service must be
  restartable and store styles in a local folder that survives restarts.
