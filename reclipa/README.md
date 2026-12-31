# Reclipa

Drop a 2-hour video. Get short clips back.

Reclipa finds the best moments in your videos automatically using AI. Upload a file or paste a link, and it transcribes the video, scores every segment for virality, and hands you the best clips ready to export.

Your video never leaves your device. Audio extraction, compression, and MP4 rendering all happen in your browser.

## What It Does

1. **You give it a video** — upload a file or paste a link from YouTube, Google Drive, Vimeo, TikTok, or any direct URL.
2. **It transcribes it** — every word, timestamped, in seconds.
3. **It scores every moment** — each segment is ranked on hook strength, retention potential, and your custom rules.
4. **It hands you the clips** — approve the ones you like, nudge the start and end times, and export.

## How to Use

### Upload or Import

Open Reclipa and drop a file onto the upload area. Supported formats: `.mp4`, `.mov`, `.mkv`, `.webm`, `.avi`, `.mp3`, `.wav`.

Or paste a link below the drop zone — Google Drive, YouTube, Vimeo, TikTok, or any direct video/audio URL. No need to download first.

If your file is large, Reclipa will compress it automatically before processing.

### Transcription

Once uploaded, Reclipa converts your video to audio and transcribes it. You'll see the full transcript with timestamps when it's done.

### Find Your Clips

Go to the **Clips** tab and click **Find Clips**. Before you do, you can:

- **Pick a strategic angle** — viral hooks, educational moments, or storytelling beats.
- **Write custom rules** in the **Profiles** tab — things like "clips must be under 60 seconds" or "prioritise moments with data reveals."

The AI returns a grid of suggested clips, each with a score out of 10, the time range, and a short reason why it was picked.

### Review and Approve

- **Approve** clips you want to keep.
- **Delete** ones you don't need.
- **Nudge** the start or end time with keyboard shortcuts: `J` / `L` for start, `I` / `O` for end (0.5s increments).

### Export

Go to the **Export** tab when you're ready:

- **MP4** — render individual clips as video files, right in your browser.
- **.SRT** — subtitles for CapCut, Premiere, DaVinci, or any editor.
- **.FCPXML** — import directly into a Premiere Pro timeline.
- **.EDL** — for legacy video editors.

## Can I Use My Own Clipping Rules?

Yes. Go to the **Profiles** tab and write your rules in the text area. They'll be applied automatically every time you find clips.

Examples:
- "Clips must be under 60 seconds"
- "Prioritise moments with data reveals or surprising stats"
- "Keep the energy high — skip slow intros"

Your profile syncs across devices so you only need to set it up once.

## Supported Links

| Platform | What works |
|----------|-----------|
| **YouTube** | Watch pages, shorts, youtu.be links |
| **Google Drive** | Share links (file must be set to "Anyone with the link can view") |
| **Vimeo** | Any vimeo.com URL |
| **TikTok** | Any tiktok.com or vm.tiktok.com URL |
| **Direct URLs** | Any direct link to a video or audio file (.mp4, .mov, .mp3, etc.) |

## Limits

- **5 free videos per day** — one transcription per video. Resets at midnight UTC. No credit card required.
- **4 MB audio limit** — extracted audio larger than this is compressed automatically before upload.
- **120 second timeout** on URL imports.

## Setup

1. Copy `.env.example` to `.env.local` and fill in real values:
   - `NEXT_PUBLIC_PRIVY_APP_ID` / `PRIVY_APP_SECRET` — from [Privy](https://console.privy.io)
   - `GROQ_API_KEY` — from [Groq](https://console.groq.com) (transcription + clip scoring)
   - `DATABASE_URL` — your Neon PostgreSQL connection string
2. Provision the database: paste `db/schema.sql` into the Neon SQL editor (one-time).
3. Run locally:

```bash
npm install
npm run dev
```

Then open `http://localhost:3000`.

## Privacy

- Audio extraction and compression happen entirely in your browser.
- Only the extracted audio is sent to Groq for transcription — your video file is never uploaded.
- When importing from a URL, the server temporarily fetches the file to stream it to you. Nothing is stored.
