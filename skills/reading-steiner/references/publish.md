# Cover, caption and posting

## Contents
1. The cover
2. `post.md`
3. Platform notes
4. Posting checklist (the user's step)

---

## 1. The cover → `out/cover.png`

`cover/` is a one-frame HyperFrames project. `new-video.mjs` fills it from flags; then you design the art.

**The recipe** (it works because the grid thumbnail is tiny: one big idea, readable at 200 px wide):
1. **Number pill**: "<label> 04/30" for a series, `#004` for a standalone video.
2. **Title** ≤ 4 words in the display font with exactly **one highlighted word**: the curiosity version of the topic, not the hook sentence (`--cover "Why the sky is [blue]"`). It should also contain the search keyword.
3. **One hero object** from the video, big (`--cover-hero`): the keycap, the hill, the sun, the coin. Replace the default hero card with real art when the video has a recognisable object: build it from the same components and SVG strokes as the video.
4. **A burst of 3–6 term stickers** coming off the hero (`--cover-stickers "Scattering,Air,Sunsets"`), mixing paper and accent stickers, slightly rotated, joined to the hero by short thick strokes. This says "a lot happens in here".
5. **Optional big mark** (`--cover-mark "?"`): a dark block with an accent glyph next to the title, when the title is short enough to leave room.
6. **One hand-written note** (`--cover-note "all in 3 seconds?!"`).
7. **The echo word** in outline behind the bottom (`--cover-echo BLUE`).
8. No logo, no face, no tagline. Covers rotate through the theme's fields by video number (`--cover-bg` to override), so the profile grid reads as a rainbow.

Everything important stays inside **y 240–1680**: Instagram's profile grid crops the 1080 × 1920 cover to the middle 3:4, and TikTok / Shorts put buttons near the edges.

```bash
cd ../cover && HF snapshot --at 0.5 -o ../out/cover-snap        # then copy the frame
cp ../out/cover-snap/frame-00-at-0.5s.png ../out/cover.png
ffmpeg -loglevel error -y -i ../out/cover.png -vf "crop=1080:1440:0:240,scale=540:-1" ../out/cover-grid.png
```
Look at `cover-grid.png`: it's what the profile grid shows. Fix anything that's cramped, covered or unreadable at that size. If earlier covers exist, compare them side by side so the grid stays consistent.

## 2. `post.md`

```markdown
## Caption
<the keyword phrase, the way people search it>? <the answer in a few words, no spoilers of the twist>
<1–2 short lines: the payoff in plain words>
<a send trigger: "Send this to the friend who …">
<series only: "Day 04/30 of <series name>. Day 01 is pinned.">

## Hashtags (max 5)
#<broad> #<broad> #<topic> #<topic> #<topic>

## Alt text
<one or two sentences describing what the video shows, with the keyword>

## Pinned comment
<a question that invites answers, or the next video's teaser>

## Alternative hooks (for trial posts)
1. <runner-up hook from script.md>
2. <runner-up hook from script.md>
```

Rules:
- **Line 1 is for search.** It holds the exact keyword phrase ("why is the sky blue"), and the same phrase is spoken in the first ~5 s and appears on the cover.
- **At most 5 hashtags**: 1–2 broad, 2–3 on the topic. No spam tags (#fyp, #viral).
- Calls to action live here, never in the voiceover.
- The same banned words as the script apply: no hype.
- **Credits:** if the voice or music licence requires attribution (for example "Voice: elevenlabs.io" on ElevenLabs' free plan), add the line here and note it in the production notes.

## 3. Platform notes

| | Instagram Reels | YouTube Shorts | TikTok |
|---|---|---|---|
| File | `out/video.mp4` (1080 × 1920, H.264 + AAC) | same | same |
| Cover | `out/cover.png`; the grid shows the 3:4 middle | pick a frame or upload `cover.png` | `cover.png` as the cover image |
| Caption | as above | title = line 1 (≤ 100 chars), description = the rest | as above |
| Safe zone check | `--safe-zone reels` | `--safe-zone shorts` | `--safe-zone tiktok` |

## 4. Posting checklist (the user's step: never post for them)

- [ ] Upload `out/video.mp4` and set `out/cover.png` as the cover; check the grid crop in the preview.
- [ ] Paste the caption, the hashtags and the alt text (Instagram: Advanced settings → Accessibility).
- [ ] Post at the channel's usual time. Cross-post the same file to the other platforms.
- [ ] Pin the comment and reply to comments in the first hour.
- [ ] If the hook is uncertain, try an alternative hook as a trial post where the platform supports it.
- [ ] Mark the video `posted` in `videos/index.md` with the date. A few days later, add reach, sends and average watch time to its notes, so the next hook learns from it.
