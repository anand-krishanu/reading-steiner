---
name: reading-steiner
description: Make narrated motion-graphics lesson videos (vertical 9:16 explainer reels for Instagram Reels, YouTube Shorts and TikTok) on any topic, end to end - a scored hook and a beginner-friendly script, a chapter storyboard, the voiceover, word-synced karaoke captions, animated scenes with full-cover transitions, the render, the cover image and the post caption. Built on the HyperFrames HTML-to-video renderer, with swappable themes and a free local voice. Use it whenever someone wants an educational or explainer short, a "faceless" teaching video, "explain X in 60 seconds", a lesson reel, a daily learning series ("day 3 of learning Y"), a video version of notes or an article, or any part of one (the hook, the script, the storyboard, the captions, the cover, the caption and hashtags), even if they don't say "motion graphics".
license: Apache-2.0. LICENSE.txt has the complete terms; bundled fonts are under the SIL Open Font License (assets/fonts/OFL-*.txt).
compatibility: Needs Node.js 18+, ffmpeg and the HyperFrames CLI (npx hyperframes, Apache-2.0, fetched on first use; Chrome is downloaded by it for rendering). The free local voice needs Python with kokoro-onnx. Designed for agents that can run shell commands, such as Claude Code.
metadata:
  author: Krishanu Anand
  version: "0.1.0"
  repository: https://github.com/anand-krishanu/reading-steiner
---

# Reading Steiner

Turn a topic into a ~30–90 second vertical lesson video that a beginner can follow after one watch: a hook that stops the scroll, one picture they can hold on to, steps that each cause the next, and motion that lands on the exact word the narrator says.

The name is a nod to the ability to keep memories across world lines. The goal of every video is the same: the viewer remembers it.

## What you get

```
videos/004-why-the-sky-is-blue/
  script.md    hooks (scored), the script table, the storyboard, simplifications, sources
  video/       the HyperFrames project: index.html (scenes), rs.js (motion engine), theme.css/.js, captions.js
  cover/       a one-frame project for the cover image
  post.md      caption, hashtags, alt text, pinned comment, alternative hooks
  out/         video.mp4, cover.png, cover-grid.png, review frames
```

## Before the first video: the workspace

Work in the user's folder (the workspace), never inside this skill. Paths below use `<skill>` for this skill's folder.

1. **Check the machine:** `node <skill>/scripts/doctor.mjs`. Fix anything it marks MISS before going further.
2. **The profile.** If the workspace has no `reading-steiner.json`, create it. Ask the user at most these, in one message, and use the defaults for anything they skip:
   - brand name and handle (for the end card), e.g. `"Tiny Lessons"`, `"@tinylessons"`; default: none
   - theme: `bold-blocks` (loud, poster-like), `chalkboard` (calm classroom) or `editorial` (magazine serif); default `bold-blocks` (`references/themes.md`)
   - audience and length tier: default "complete beginners", `lesson` (~90 s); also `short` (~35 s) and `explainer` (~60 s)
   - voice: default the free local Kokoro voice `af_heart`; or ElevenLabs, another TTS, or their own recording (`references/build.md` §1)
   - an optional series, e.g. 30 days with the label "Day"

```json
{
  "brand": "Tiny Lessons", "handle": "@tinylessons",
  "theme": "bold-blocks", "language": "en",
  "audience": "complete beginners", "length": "lesson",
  "series": { "label": "Day", "total": 30 },
  "voice": { "engine": "kokoro", "id": "af_heart", "speed": 0.9 },
  "pace_wpm": [145, 160],
  "platform": "reels",
  "end": { "sting": null },
  "music": null
}
```
Save every lasting decision the user makes (the voice, the pace, a theme tweak) back into this file, so the next video matches without asking again.

## The pipeline

Stop at the two gates. Everything after a gate costs time or money, so get sign-off on the words first.

### 0. Orient
Read `reading-steiner.json` and `videos/index.md` (if they exist). Work out the number, the series slot, the topic and what comes next. If the video folder already exists, resume from the stage it reached.

Scaffold:
```bash
node <skill>/scripts/new-video.mjs --slug why-the-sky-is-blue --title "Why the sky is blue" \
  [--series 4/30] [--next "How rainbows form"] [--cover "Why the sky is [blue]"] [--theme chalkboard]
```
(`--help` text is at the top of the script: cover stickers, hero, mark, note, tag, sting, …)

### 1. Script → `script.md`
Read `references/lesson-script.md` and follow it: the lesson arc, the teach-like-a-friend rules, the length tier, and the accuracy pass. **Work the hook properly every time**: three options from different patterns, all six hook tests, scored, with the spoken line, on-screen headline and first visual agreeing.

### 2. Storyboard → also in `script.md`
Group the lines into chapters of 2–4 lines. For each: lines, colour field (from the theme), transition in, headline (one highlighted word), beats tied to spoken words, echo word. `references/design-system.md` lists the components, transitions and moves.

> **Gate 1: show the user the hook options, the script and the storyboard.** Wait for approval or edits before you make any audio.

### 3. Voice and captions
Follow `references/build.md` §1–2: generate `video/assets/vo.wav` with the profile's voice, transcribe it for word timestamps, then run `make-captions.mjs --apply`, which writes the karaoke captions and locks every scene to the voice.

### 4. Build the scenes
Follow `references/build.md` §3 and `references/design-system.md`. One `<section>` per chapter; every beat timed to a spoken word with `RS.W("word", after)`; colour fields and transitions declared with `data-bg` / `data-tx` and wired by `RS.finish()`. Use the `rs.js` helpers; if a move is genuinely missing, add it to `rs.js` in the video *and* propose it upstream.

### 5. Check
`check --safe-zone <platform>`, then `snapshot --review`. Read the beat sheet against the frame checklist (`design-system.md` §10) and every seam strip: the frame at each cut must be a solid colour field.

### 6. Render and verify
Render to `out/video.mp4`, then pull real frames with ffmpeg and look at them. A snapshot can show the right fonts while the render falls back to Times, so only rendered frames count (`build.md` §6).

### 7. Cover and post
Follow `references/publish.md`: design the cover (recipe in §1), render it to `out/cover.png`, and write `post.md`.

> **Gate 2: show the user the video, the cover and `post.md`.** Posting is always the user's step. Never post for them.

### 8. Log it
Update the row in `videos/index.md`: status, length, word count, and anything the user changed and why, so the next video learns from it.

## Non-negotiables

- **A worked hook, every time,** on screen and spoken at frame 0. No intro, no logo at the start, no "hey guys".
- **Teach a beginner:** plain words before terms, one everyday analogy, signposted steps, a recap. Slow teacher pace (145–160 wpm).
- **Full frames:** header, headline, stage, captions and the echo band are all occupied; nothing static for more than ~2 s.
- **One theme per video, used as designed:** its colour fields, its four fonts (shipped as files), cards with hard offset shadows.
- **Transitions fully cover the frame at the cut,** and colour fields only change under that cover. No glitches, no crossfades.
- **Captions always in the same place and style,** ≤ 4 words a group, the spoken word on the accent block.
- **Facts are correct.** Simplify, never say something false, never invent a statistic. Name what you simplified.
- **Never use:** glow, neon, lens flares, particles, purple-blue "AI" gradients, stock robots or glowing brains, soft drop shadows, linear easing on movement.
- **Original work only:** don't copy another creator's characters, mascots, art or exact formats.

## Reference files

| File | Read it at | Holds |
|---|---|---|
| `references/lesson-script.md` | step 1–2 | the lesson arc, length tiers, teaching rules, the hook system, storyboard columns, template, worked example |
| `references/design-system.md` | step 2, 4, 5 | the frame grid, components, scene recipe, transitions, the `RS` motion API, the anti-glitch contract, captions, checklist, banned list |
| `references/themes.md` | setup, or when changing the look | built-in themes, the theme JSON format, making and switching themes |
| `references/build.md` | step 3–6 | voice options, transcription, captions, building scenes, sound, check, render, verify, gotchas and accepted warnings |
| `references/publish.md` | step 7 | the cover recipe, caption formula per platform, hashtags, alt text, posting checklist |

Scripts: `doctor.mjs` (setup check), `new-video.mjs` (scaffold), `make-captions.mjs` (captions + timing), `set-theme.mjs` (switch a video's theme). Assets: `assets/video-template/`, `assets/cover-template/`, `assets/themes/`, `assets/fonts/`.
