# STYLE-GUIDE.md — Personal Clipping Style

> Load this file at the start of every clipping run. It is the source of truth for how
> clips should look, feel, and cut. When the user corrects a clip, append the correction
> to the Feedback Log at the bottom and promote it into the rules above.

**Status:** starter draft — brand details and reference-clip measurements still to fill in.
**Content type:** talking-head / podcast / interviews
**Output:** 9:16 vertical, 30–60s, burned-in captions

---

## 1. Creator profile

| Field | Value |
|---|---|
| Name | `TODO` |
| Handle | `TODO` (e.g. `@handle`, no spaces) |
| Niche (topic + audience) | `TODO` — one sentence |
| Language | `en` |
| CTA | `TODO` — subscribe line / button text |

The agent uses these for hooks, titles, examples, and the CTA card.

---

## 2. Clip selection rules

- **Coherence first.** A clip must have hook → payoff. Score every candidate 1–10 for
  coherence; only keep **≥ 8.5**. A punchy line without a payoff is not a clip.
- **Duration:** 30–60s target. Hard floor 20s, hard ceiling 75s.
- **One idea per clip.** If a segment contains two stories, split or drop it.
- **Open on the strongest sentence**, not on the setup. Trim preamble before the hook.
- **End on the punchline / resolution.** No trailing "so yeah, anyway" tail.
- **Topic focus:** prefer segments that stand alone without prior context.
- **Prefer:** concrete numbers, contrarian takes, specific stories, quotable lines.
- **Avoid:** inside jokes needing context, sponsor reads, housekeeping, rambling intros.

---

## 3. Pacing and cuts

- Cut on **word boundaries**, never mid-word or mid-breath.
- Remove silences longer than **400 ms**; tighten pauses to 150–250 ms.
- Remove filler words (um, uh, like, you know) **only when removal is inaudible**.
- Remove retakes: keep the last clean take, drop the false starts.
- Target cut density: roughly **1 cut every 3–6 seconds** in talking-head clips.
- **No generic zooms** for their own sake. A punch-in only on a key line, max 1.08×.

---

## 4. Captions

| Property | Value |
|---|---|
| Style | Bold (word-by-word highlight) — swap to Bounce for high-energy moments |
| Font | Montserrat Bold 800 (Bounce: Bangers) |
| Size | 72 px (Bounce: 84 px) |
| Text transform | UPPERCASE |
| Words per page | 2–3 (Bounce: 1–2) |
| Text color | White `#FFFFFF` |
| Active word | Yellow `#FFD700` |
| Outline | 3 px black, all four directions |
| Position | Bottom: 350 px from bottom edge (above platform UI safe zone) |
| Animation | Pop-in spring `{mass: 1, damping: 12, stiffness: 200}` |

- Captions must land on the **word timing** from word-level transcription, not sentence timing.
- Keep captions out of the bottom 350 px and the top 200 px (platform UI safe zones).
- **Never** caption the entire clip wall-to-wall at maximum size — leave breathing room.

---

## 5. Framing (9:16)

- 1080×1920 output.
- Face-tracked reframe: keep the speaker's **eyes in the upper third**, centered horizontally.
- Keep the full head in frame with ~10% headroom; never crop the chin or the top of the head.
- When two speakers: split-screen or active-speaker cut, whichever keeps both faces readable.
- No letterboxing, no stretched footage, no blurred-bar padding unless explicitly asked.

---

## 6. Audio

- Loudness normalize to **-14 LUFS** integrated, true peak ≤ -1 dBTP.
- Music bed: **-28 dB** under voice, ducked 0.5 on speech.
- SFX: **-28.5 dB**, only on transitions or punchlines, never on every cut.
- Keep the speaker's natural energy — do not over-compress or gate the voice.

---

## 7. Never do

- No generic zoom-ins on every line.
- No over-captioning: no full-sentence karaoke blocks, no emoji spam.
- No stock B-roll unless it genuinely clarifies the point.
- No AI-slop transitions (spins, glitches, whip-pans for no reason).
- No music louder than the voice.
- No clips that start mid-thought or end mid-sentence.
- No invented claims, no fabricated quotes in captions or titles.

---

## 8. Hook and title rules

- Hook text ≤ 6 words, present tense, concrete.
- First 3 seconds must state the stakes or the contrarian claim.
- No clickbait that the clip doesn't pay off.
- Title on platform: one clear idea, no hashtag stuffing.

---

## 9. Feedback Log

Append every correction here, then fold it into the rules above. Newest at the bottom.

| Date | Correction | Promoted to rule? |
|---|---|---|
| — | — | — |
