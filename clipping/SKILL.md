---
name: clipping-from-podcast
description: Use when asked to turn a long video, podcast, interview, webinar, livestream VOD, or YouTube link into vertical short clips, Shorts, Reels, or TikToks, and when those clips must match a saved personal style.
---

# Clipping from Podcast

## Overview

Long talking-head footage becomes 9:16 clips by transcription first, scoring second, cutting third.
Everything the output looks and sounds like comes from `STYLE-GUIDE.md`, which loads before any cut.

Core principle: never let the editor look at pixels before the transcript has been scored.
Cheap text passes reject 90% of footage; only accepted segments get frames processed.

## When to Use

Use for: podcasts, interviews, webinars, talking-head YouTube, livestream VODs, and any request
naming Shorts / Reels / TikTok / vertical clips / "clip this".

Not for: pure gameplay or sports highlights (motion-scored, not transcript-scored), or edits that
keep a 16:9 horizontal master.

## Preflight

Check in this order and stop at the first missing item:

1. `ffmpeg -version` and `ffprobe -version` present.
2. `STYLE-GUIDE.md` readable from the project root — if missing, generate it from
   `video-agent/styles/default/style.json` and ask the user for the creator fields.
3. Word-level transcription available. Prefer `ffmpeg-skill`'s bundled speech setup
   (`npx ffmpeg-skill setup speech`, 250 MB, no Python). Fallback: `faster-whisper`
   on `small` with word timestamps.
4. Source file exists and `ffprobe` reports a valid audio stream. Refuse to run on a file
   with no audio track — scoring is transcript-based.

## Pipeline

### 1. Transcribe with word timings

Produce a transcript carrying `word / start / end` for every word. Sentence-level timings are
unusable for caption sync and for word-boundary cuts.

### 2. Segment and score

Split into coherent candidate segments at natural speaker turns. Score each on:

| Axis | Weight | Question |
|---|---|---|
| Coherence (hook → payoff) | 40% | Does it stand alone and resolve? |
| Hook strength (first 3s) | 25% | Would a stranger stop scrolling? |
| Emotional charge | 15% | Is there a stance, story, or surprise? |
| Quotability | 10% | Is there one clip-worthy sentence? |
| Specificity | 10% | Numbers, names, concrete detail? |

Keep only segments scoring **≥ 8.5 overall on coherence**, then rank the rest by the weighted total.
Target 5–10 candidates per 60 minutes of source. Report scores and let the user pick.

### 3. Snap boundaries

Snap every start and end to a word boundary from the transcript, then add 120 ms of lead and
250 ms of tail padding. Never cut mid-word, never start mid-thought.

### 4. Reframe to 9:16

Face-track the speaker, keep eyes in the upper third, ~10% headroom. Two speakers: split-screen
or active-speaker cuts. Verify with a still from the middle of each clip before rendering.

### 5. Captions

Render word-by-word with the style from `STYLE-GUIDE.md` (default: Montserrat 800, uppercase,
white, yellow active word, 3 px black outline, bottom 350 px). Timing must come from the
word timings, never from an even distribution across the clip.

### 6. Audio

Remove silences > 400 ms, tighten the rest to 150–250 ms, drop inaudible fillers. Normalize to
-14 LUFS integrated, true peak ≤ -1 dBTP. Music -28 dB ducked 0.5 under voice.

### 7. Export and verify

1080×1920, H.264, AAC 192 kbps, 30 fps. Then verify, per clip:

- `ffprobe` reports 1080×1920 and duration inside 20–75 s.
- Extract 3 stills (start / middle / end) and inspect them for cropped heads and caption collisions.
- Measure loudness with `ffmpeg -af ebur128` and confirm -14 LUFS ± 1.
- Confirm captions land on the spoken words in the first and last 5 seconds.

Report any failed check instead of shipping the clip.

## Style memory

`STYLE-GUIDE.md` is the durable artifact. After every round of human corrections:

1. Append the correction to its Feedback Log with a date.
2. Promote it into the matching rule section.
3. Mirror mechanical values (caption size, colors, pacing numbers) into
   `video-agent/styles/<name>/style.json` so the render engine picks them up.

Never edit the guide silently — the log is what makes the next run better.

## Common Mistakes

| Mistake | Fix |
|---|---|
| Scoring on the full transcript at once | Segment first; long context dilutes scores |
| Sentence-level timings for captions | Word-level timings, always |
| Cutting on silence detection only | Cut on word boundaries; silence detection misses mid-word gaps |
| Rendering every candidate | Present scores, let the human pick, render only accepted clips |
| Caption text at the frame edge | Keep 350 px bottom / 200 px top clear |
| Zoom on every line | One punch-in per clip maximum, on the key line |
| Trusting a green render | Inspect stills and measure loudness before reporting done |
