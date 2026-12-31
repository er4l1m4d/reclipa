# AI Clipping Backend Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A single-user fork of Clipmatic that renders 9:16 word-captioned clips on an Altare VM and can learn a style from reference clips.

**Architecture:** Next.js fork of Clipmatic (no auth, no DB, localStorage profile) calls a FastAPI service on the VM. Groq stays for transcription (word timestamps) and scoring; the VM does fetch, face-track reframe, ASS captions, render, and style measurement.

**Tech Stack:** Next.js 16 / React 19 / Tailwind 4 (existing), FastAPI + ffmpeg + OpenCV + librosa + yt-dlp (VM), pydantic, pytest.

**Spec:** `docs/superpowers/specs/2026-12-30-ai-clipping-backend-design.md`

## Global Constraints

- Transcription stays on Groq `whisper-large-v3`; captions need `timestamp_granularities[]=word`.
- Output is 1080×1920 H.264 + AAC, 30 fps; loudness -14 LUFS, true peak ≤ -1 dBTP.
- No Privy, no Neon, no credits, no account UI in the fork.
- VM: Debian, root, 4 CPU, 8 GB RAM, 40 GB disk; service must survive restart with styles on disk.
- Render must stream progress; a 60 s clip target < 2 minutes on 4 CPU.
- Captions live in the bottom 350 px; captions are ASS `\k` karaoke timing burned by ffmpeg.
- No API keys in the repo; Groq key comes from the environment only.

## Review Focus

- A clip whose face is never detected must still render (center crop fallback, no crash).
- A source with no audio track or an invalid path must return a 4xx error, not a 500, and not hang the job queue.
- Word timings missing for part of a clip must fall back to even caption timing rather than dropping captions.
- Two jobs submitted at once must not overwrite each other's output files.
- Style extraction on a clip shorter than 5 s or with no speech must still return a valid `style.json` with defaults flagged `measured: false`.

---

## Phase 0 — Fork Clipmatic, strip auth and credits

### Task 1: Create the personal repo from Clipmatic

**Files:**
- Clone `er4l1m4d/Clipmatic` into a new repo `clipmatic-personal`
- Delete: `app/api/user/profile/`, `components/account-button.tsx`, `components/privy-provider.tsx`, `lib/auth-server.ts`, `lib/check-credits.ts`, `lib/neon.ts`, `db/`
- Modify: `app/layout.tsx`, `app/page.tsx`, `app/api/transcribe/route.ts`, `app/api/grade-clips/route.ts`, `app/api/fetch-media/route.ts`, `package.json`

**Interfaces:**
- Produces: a `useProfile()` hook consumed by `app/page.tsx` returning `{agencyRules, strategicAngle, activeStyle}`.

- [ ] **Step 1:** `gh repo create clipmatic-personal --private --source=. --push` after copying the tree from `~/.capy/work/clipmatic-ref` into a fresh folder.
- [ ] **Step 2:** Remove `@privy-io/*`, `@neondatabase/serverless` from `package.json`; remove `PrivyProvider` wrapper from `app/layout.tsx`.
- [ ] **Step 3:** Delete the auth checks (`const { userId } = await auth(); if (!userId) ...`) from `transcribe`, `grade-clips`, `fetch-media`, and delete `checkCredits`/`incrementCredits` calls.
- [ ] **Step 4:** Run `npm install && npm run typecheck` — expect zero errors.
- [ ] **Step 5:** Commit `"chore: fork clipmatic and strip auth, credits, neon"`.

### Task 2: Local profile store

**Files:**
- Create: `lib/use-profile.ts`
- Modify: `app/page.tsx` (replace `/api/user/profile` fetch with `useProfile()`)

**Interfaces:**
- Consumes: none.
- Produces: `export function useProfile(): { agencyRules: string; setAgencyRules: (v: string) => void; strategicAngle: string; setStrategicAngle: (v: string) => void; activeStyle: StyleJson | null; setActiveStyle: (s: StyleJson | null) => void; isSaving: boolean }`
- Storage key: `clipmatic.profile.v1` in `localStorage`.

- [ ] **Step 1: Write the failing test** in `test/use-profile.test.tsx` using `@testing-library/react` and jsdom:
  `it("persists agencyRules to localStorage", () => { renderHook(() => useProfile()); act(() => result.current.setAgencyRules("keep clips under 60s")); expect(JSON.parse(localStorage.getItem("clipmatic.profile.v1")!).agencyRules).toBe("keep clips under 60s"); })`
- [ ] **Step 2:** `npm test -- use-profile` — expect FAIL (module not found).
- [ ] **Step 3:** Implement `useProfile` with `useState` + `useEffect` read/write to `localStorage`, 400 ms debounce, `isSaving` true during the debounce.
- [ ] **Step 4:** Run `npm test -- use-profile` — expect PASS.
- [ ] **Step 5:** Commit `"feat: local profile store"`.

### Task 3: Word-level transcript

**Files:**
- Modify: `lib/use-upload-pipeline.ts`, `app/api/transcribe/route.ts`, `types/index.ts`
- Test: `test/word-timings.test.ts`

**Interfaces:**
- Produces: `export interface WordTiming { word: string; start: number; end: number }` and `words: WordTiming[]` on the transcript response.
- `app/api/transcribe/route.ts` must send `response_format=verbose_json` and `timestamp_granularities[]=word` to Groq.

- [ ] **Step 1: Write the failing test** asserting `normalizeWords({ words: [{ word: " hi", start: 0.1, end: 0.4 }] })` returns `[{ word: "hi", start: 0.1, end: 0.4 }]` and that a payload without `words` returns `[]`.
- [ ] **Step 2:** `npm test -- word-timings` — expect FAIL.
- [ ] **Step 3:** Add `normalizeWords` to `lib/word-timings.ts`, wire through `use-upload-pipeline.ts` so `transcript.words` is stored with the segments.
- [ ] **Step 4:** `npm test -- word-timings` — expect PASS.
- [ ] **Step 5:** Commit `"feat: word-level transcript from groq"`.

### Task 4: Drop browser rendering

**Files:**
- Modify: `lib/use-render-export.ts`, `components/export-section.tsx`
- Delete: `lib/render-clips.ts`, `lib/ffmpeg.ts`, `public/ffmpeg/*` (if present), `@ffmpeg/ffmpeg`, `@ffmpeg/util`

**Interfaces:**
- Produces: `useRenderExport` posts `{source, clips, words, style}` to the VM `/render` and polls `/jobs/{id}`; same previous `{renderProgress, renderedClips}` shape so `export-section.tsx` needs only the endpoint string changed.

- [ ] **Step 1:** Change `useRenderExport` to call `VM_URL + "/render"`; pass `VM_URL` from `NEXT_PUBLIC_VM_URL`.
- [ ] **Step 2:** Remove `-c copy` browser path and the `ffmpeg` availability check.
- [ ] **Step 3:** `npm run typecheck` — expect zero errors.
- [ ] **Step 4:** Commit `"refactor: render on vm instead of browser"`.

---

## Phase 1 — VM render service

### Task 5: Service scaffold

**Files:**
- Create on VM: `/opt/clipper/app.py`, `/opt/clipper/requirements.txt`
- Test: `/opt/clipper/tests/test_health.py`

**Interfaces:**
- Produces: `GET /health` → `{"ok": true, "ffmpeg": "<version>"}`; `POST /fetch {url} -> {file_id}`; `POST /render {source, clips, words, style} -> {job_id}`; `GET /jobs/{job_id} -> {status, progress, outputs}`.

- [ ] **Step 1:** Write `test_health.py`: `def test_health(client): assert client.get("/health").json()["ok"] is True`.
- [ ] **Step 2:** Run pytest — expect FAIL.
- [ ] **Step 3:** Implement FastAPI app with CORS for the frontend origin.
- [ ] **Step 4:** Run pytest — expect PASS.
- [ ] **Step 5:** Commit `"feat: vm service scaffold"`.

### Task 6: Face-track reframe

**Files:**
- Create: `/opt/clipper/crop.py`
- Test: `/opt/clipper/tests/test_crop.py`

**Interfaces:**
- Produces: `face_box(frame: np.ndarray) -> tuple[int,int,int,int] | None`; `crop_window(boxes, w, h, headroom=0.1) -> list[tuple[int,int,int,int]]` cropped to 9:16.

- [ ] **Step 1:** Test: an empty `boxes` list returns a center crop of size `min(w, h*9/16)`; a box near the top keeps the face in the upper third (assert `center_y < 0.45*h`).
- [ ] **Step 2:** Run pytest — expect FAIL.
- [ ] **Step 3:** Implement with OpenCV Haar cascade (`haarcascade_frontalface_default.xml`), sample every 0.5 s, median-smooth.
- [ ] **Step 4:** Run pytest — expect PASS.
- [ ] **Step 5:** Commit `"feat: face-track crop"`.

### Task 7: ASS captions

**Files:**
- Create: `/opt/clipper/captions.py`
- Test: `/opt/clipper/tests/test_captions.py`

**Interfaces:**
- Produces: `build_ass(words: list[WordTiming], style: dict, clip_start: float, clip_end: float) -> str` returning an ASS document with `\k` karaoke timings, 2–3 words per page per `style.captions.maxWords`.

- [ ] **Step 1:** Test: words `[{"word":"hello","start":10,"end":10.4},{"word":"world","start":10.4,"end":10.9}]` with `clip_start=0` produce a Dialogue line containing `{\k40}hello{\k50}world` and `Style: Default` with `Fontsize` equal to the style value.
- [ ] **Step 2:** Run pytest — expect FAIL.
- [ ] **Step 3:** Implement the ASS writer; active word colored via `{\1c&H00D7FF&}` drawn from `style.captions.activeColor`.
- [ ] **Step 4:** Run pytest — expect PASS.
- [ ] **Step 5:** Commit `"feat: ass karaoke captions"`.

### Task 8: Render job

**Files:**
- Modify: `/opt/clipper/app.py`
- Test: `/opt/clipper/tests/test_render.py`

**Interfaces:**
- Consumes: `face_box`, `crop_window`, `build_ass`.
- Produces: `POST /render` starts a background thread per clip writing `/opt/clipper/out/<job_id>/<clip index>.mp4`; `GET /jobs/{id}` reports `{status: "queued|rendering|done|error", progress: 0..1, outputs: [{title, path}]}`.

- [ ] **Step 1:** Test: render a 4 s synthetic test video (`ffmpeg -f lavfi -i testsrc=...`) through the function and assert the output exists, is 1080×1920, and `ffprobe` reports duration within ±0.3 s.
- [ ] **Step 2:** Run pytest — expect FAIL.
- [ ] **Step 3:** Implement with `ffmpeg -i src -vf "crop=...,scale=1080:1920,ass=..." -c:a aac -movflags +faststart`; two jobs write under separate `job_id` dirs.
- [ ] **Step 4:** Run pytest — expect PASS.
- [ ] **Step 5:** Commit `"feat: render job endpoint"`.

### Task 9: Wire frontend render to VM

**Files:**
- Modify: `lib/use-render-export.ts`, `components/export-section.tsx`, `.env.example`

**Interfaces:**
- Consumes: `NEXT_PUBLIC_VM_URL`; `POST /render`, `GET /jobs/{id}`.

- [ ] **Step 1:** Add `NEXT_PUBLIC_VM_URL` to `.env.example` and `lib/env.ts`.
- [ ] **Step 2:** Poll `/jobs/{id}` every 1 s until `done`, mapping `progress` onto the existing progress bar.
- [ ] **Step 3:** `npm run typecheck && npm run build` — expect success.
- [ ] **Step 4:** Manual: submit one clip from a real podcast URL and confirm the MP4 appears with captions.
- [ ] **Step 5:** Commit `"feat: frontend render via vm"`.

---

## Phase 2 — Style extraction

### Task 10: Cut, face, beat measurements

**Files:**
- Create: `/opt/clipper/style_measure.py`
- Test: `/opt/clipper/tests/test_style_measure.py`

**Interfaces:**
- Produces: `measure(source: str) -> dict` with `cuts_per_second`, `face_size_ratio`, `zoom_max`, `beat_bpm`, `sfx_per_minute`, `music_db_under_voice`.

- [ ] **Step 1:** Test: on a synthetic 10 s video with a face-free test pattern, `measure` returns the keys with numeric values and `cuts_per_second` is a float ≥ 0.
- [ ] **Step 2:** Run pytest — expect FAIL.
- [ ] **Step 3:** Implement cuts via `ffmpeg -vf "select='gt(scene,0.3)',showinfo" -f null -` parsing timestamps; face via `crop.face_box`; beat/SFX via librosa.
- [ ] **Step 4:** Run pytest — expect PASS.
- [ ] **Step 5:** Commit `"feat: style measurement"`.

### Task 11: Caption probing and style.json

**Files:**
- Modify: `/opt/clipper/style_measure.py`
- Test: `/opt/clipper/tests/test_style_measure.py`

**Interfaces:**
- Produces: `probe_captions(source) -> {position, size, color, activeColor, has_outline} | None`, then `build_style(measurements, name) -> (style_json, guide_markdown)` with defaults filled and `measured` flags.

- [ ] **Step 1:** Test: `probe_captions` returns `None` on a video with no text; `build_style` fills default `captions.size == 72` when probing returned `None` and marks `measured: false`.
- [ ] **Step 2:** Run pytest — expect FAIL.
- [ ] **Step 3:** Implement bottom-band bright-mask + tesseract when installed; otherwise return `None`.
- [ ] **Step 4:** Run pytest — expect PASS.
- [ ] **Step 5:** Commit `"feat: caption probing and style emission"`.

### Task 12: Style endpoints and storage

**Files:**
- Modify: `/opt/clipper/app.py`
- Create on VM: `/opt/clipper/styles/<id>/style.json`, `STYLE-GUIDE.md`
- Test: `/opt/clipper/tests/test_styles.py`

**Interfaces:**
- Produces: `POST /style/extract {source, name} -> {style_id, style, guide}`; `GET /styles -> [{id, name, style}]`; `POST /styles/{id}/activate -> {ok}`; active style persisted in `/opt/clipper/styles/active.json`.

- [ ] **Step 1:** Test: extract a style into a temp dir then `GET /styles` contains it, and a restart of the app still lists it (read from disk).
- [ ] **Step 2:** Run pytest — expect FAIL.
- [ ] **Step 3:** Implement endpoints and atomic JSON writes (`tmp` then `rename`).
- [ ] **Step 4:** Run pytest — expect PASS.
- [ ] **Step 5:** Commit `"feat: style endpoints"`.

### Task 13: References tab in frontend

**Files:**
- Create: `components/references-section.tsx`
- Modify: `components/sidebar.tsx`, `components/mobile-nav.tsx`, `app/page.tsx`

**Interfaces:**
- Consumes: `POST /style/extract`, `GET /styles`, `POST /styles/{id}/activate`, existing `/api/fetch-media` for links.
- Produces: a References section listing styles with an active radio, an "Extract style" form (upload or link + name), and a preview of the generated guide.

- [ ] **Step 1:** Add `references` to the sidebar nav and render `ReferencesSection`.
- [ ] **Step 2:** Upload path: send the file to `/fetch` (or `/upload`) then `POST /style/extract`.
- [ ] **Step 3:** `npm run typecheck && npm run build` — expect success.
- [ ] **Step 4:** Commit `"feat: references tab"`.

---

## Phase 3 — Apply and verify

### Task 14: Apply style to render

**Files:**
- Modify: `/opt/clipper/app.py`, `lib/use-render-export.ts`

**Interfaces:**
- Consumes: active style from `/styles/active.json` or the `style` body field.
- Produces: render uses `style.captions` (font/size/colors/position) and `style.pace.silenceMs` when trimming.

- [ ] **Step 1:** Test: `build_ass` with an extracted style produces `Fontsize` and `PrimaryColour` equal to the style values.
- [ ] **Step 2:** Run pytest — expect PASS after wiring.
- [ ] **Step 3:** Manual end-to-end: one podcast link → extract style from a reference → render 1 clip → inspect stills + `ffprobe` (1080×1920, loudness -14 LUFS).
- [ ] **Step 4:** Commit `"feat: render with active style"`.

### Task 15: Final verification

- [ ] **Step 1:** `pytest /opt/clipper/tests -q` all pass.
- [ ] **Step 2:** `npm test && npm run typecheck && npm run build` all pass.
- [ ] **Step 3:** Render one 60 s clip and confirm: 1080×1920, captions on word timing, face tracked, loudness -14 LUFS, duration within ±0.5 s of requested.
- [ ] **Step 4:** Extract a style from a second creator's clip and confirm the next render visibly uses its caption colors and position.

---

## Phase 4 — UI rework (Reclipa frontend)

**Skills to load for every UI task in this phase (in this order):**

1. **`impeccable`** — the broad redesign/polish pass: hierarchy, spacing, typography, states, responsive, accessibility.
2. **`design-taste-frontend`** — the anti-slop pass: kills templated defaults, audit-first, strict pre-flight check.
3. **`ui-ux-pro-max`** — the design-intelligence lookup: palettes, font pairings, UX guidelines, Tailwind/Next.js patterns.
   Bonus for motion/polish: `emil-design-eng`.

**Workflow per screen:** run `impeccable` to audit → apply `design-taste-frontend` pre-flight → pull concrete tokens/palettes from `ui-ux-pro-max` → implement → re-run the anti-slop check before commit.

### Task 16: Rename and brand pass
- [ ] Rename app metadata, README, package name to Reclipa (done in Phase 0).
- [ ] Replace Clipmatic copy and "Five videos a day, free" credit copy.
- [ ] Logo/wordmark (Reclipa) and favicon.

### Task 17: Rework the shell
- [ ] Sidebar, top nav, mobile nav, empty states under `impeccable` + `design-taste-frontend`.
- [ ] Add the References tab entry to the nav.

### Task 18: Rework Upload, Clips, Export
- [ ] Apply `ui-ux-pro-max` palette and type scale; verify contrast and safe areas.
- [ ] Review each screen against the anti-slop pre-flight.

### Task 19: UI verification
- [ ] `npm run build` passes.
- [ ] Screenshot each section at 390px and 1440px and inspect.
