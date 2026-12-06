# Reading Steiner

**An agent skill that turns a topic into a narrated motion-graphics lesson video**: 9:16, 30–90 seconds, for Instagram Reels, YouTube Shorts and TikTok. You say "explain why the sky is blue". Your agent writes a scored hook and a beginner-friendly script, storyboards it, records the voice, syncs karaoke captions to every word, animates the scenes, renders the MP4, and designs the cover and the post caption.

<p align="center">
  <img src="docs/demo.gif" width="300" alt="Clips from the example video: 'Not the ocean' hook, an air molecule knocking blue light sideways, and the sunset path" />
  &nbsp;&nbsp;
  <img src="docs/cover.jpg" width="300" alt="The example cover: 'Why the sky is blue' with a scattering diagram" />
</p>

The example above was made start to finish with this skill and a free local voice. Its script, scenes and post are in [`examples/why-the-sky-is-blue`](examples/why-the-sky-is-blue).

> *Reading Steiner* is the ability, in Steins;Gate, to remember across world lines. Every video made with this skill aims for the same thing: the viewer still remembers it after one watch.

## What it does

| Stage | What the skill makes |
|---|---|
| **Hook** | three hooks from different patterns, each scored on scroll-stop, curiosity gap and concreteness (out of 15); the winner is on screen and spoken at frame 0 |
| **Script** | a lesson for a complete beginner: one everyday picture, steps that cause each other, the term named only after the thing is shown, an accuracy pass with sources |
| **Storyboard** | 2–4 lines per chapter, each with a colour field, a transition, a headline with one highlighted word, and beats tied to spoken words |
| **Voice** | free and offline with Kokoro, or ElevenLabs, any other TTS, or your own recording |
| **Captions** | word-level karaoke captions aligned to the script's spelling; every scene and beat locked to the voice |
| **Motion** | a small GSAP engine (`rs.js`): headline reveals, pops, slams, draw-ons, counters, and full-cover transitions (flood, slab, zoom, whip, shutter) that never show a glitch at the cut |
| **Render** | 1080 × 1920 MP4 through [HyperFrames](https://hyperframes.heygen.com), checked frame by frame (layout, contrast, safe zones, seams) |
| **Publish** | a cover that reads in the 3:4 profile grid, plus caption, hashtags, alt text, pinned comment and alternative hooks. Posting is always left to you |

Two gates keep you in charge: the agent stops for your OK on the hook, script and storyboard before making any audio, and again before you post.

## Themes

The look is a single JSON file: four fonts, card style and 3–6 colour fields. Layout, motion and transitions are the same in every theme, so any storyboard works in any of them. Three are built in, and you can [make your own](skills/reading-steiner/references/themes.md).

<p align="center"><img src="docs/themes.jpg" width="720" alt="The same example video in three themes: bold-blocks, chalkboard and editorial" /></p>

| Theme | Feel |
|---|---|
| `bold-blocks` | loud neo-brutalist poster: saturated fields, condensed uppercase, hard shadows (top row) |
| `chalkboard` | calm classroom: board green and slate, chalk-yellow highlighter (middle) |
| `editorial` | magazine explainer: serif headlines, warm paper, one red accent (bottom) |

## Install

**Claude Code (plugin marketplace):**
```
/plugin marketplace add anand-krishanu/reading-steiner
/plugin install reading-steiner@reading-steiner
```

**Any agent that supports [Agent Skills](https://agentskills.io):** copy `skills/reading-steiner` into your agent's skills folder. For Claude Code that's `~/.claude/skills/` (all projects) or `.claude/skills/` in a project:
```bash
git clone https://github.com/anand-krishanu/reading-steiner
cp -r reading-steiner/skills/reading-steiner ~/.claude/skills/
```

The skill runs commands on your machine, so it needs an agent with shell access (Claude Code, or similar). It won't work in a chat-only sandbox.

### Requirements

- Node.js 18+ and ffmpeg
- The HyperFrames CLI. It's fetched on first use with `npx hyperframes@0.10` and downloads its own Chrome for rendering
- For the free local voice: Python 3 with `kokoro-onnx` (setup in [`references/build.md`](skills/reading-steiner/references/build.md) §1)

Check everything with:
```bash
node ~/.claude/skills/reading-steiner/scripts/doctor.mjs
```

## Use it

In an empty folder (your workspace), ask your agent in plain words:

- "Make a 40-second video explaining why the sky is blue."
- "Start a 30-day series teaching statistics from zero. Day 1 is 'what is an average'."
- "Turn these notes into a 60-second explainer reel, chalkboard theme."
- "Write three hooks for a video on compound interest."
- "Redo the captions for video 004" / "Make the cover for the sunset video."

On the first video it asks a few questions once (brand name and handle, theme, length, voice, an optional series) and saves the answers in `reading-steiner.json`, so every later video matches. Each video gets its own folder:

```
videos/001-why-the-sky-is-blue/
  script.md   hooks (scored), script, storyboard, simplifications, sources
  video/      the HyperFrames project (scenes, motion engine, theme, captions, voice)
  cover/      the cover project
  post.md     caption, hashtags, alt text, pinned comment
  out/        video.mp4, cover.png, cover-grid.png, review frames
```

## What's in the repo

```
skills/reading-steiner/
  SKILL.md                  the workflow the agent follows
  references/               lesson-script, design-system, themes, build, publish guides
  scripts/                  doctor, new-video (scaffold), make-captions, set-theme (Node, no dependencies)
  assets/video-template/    index.html skeleton, rs.js (motion engine), rs.css (components)
  assets/cover-template/    the cover project
  assets/themes/            bold-blocks, chalkboard, editorial
  assets/fonts/             OFL fonts used by the themes
examples/why-the-sky-is-blue/   a complete example video's sources
```

## Principles

- **Teach, don't hype.** Plain words before terms, one picture per idea, a slow teacher pace (145–160 wpm). No "mind-blowing", no "follow for more" in the voiceover.
- **Facts are checked.** Every script has an accuracy pass, a "simplifications" note and sources. No invented statistics.
- **Original work.** No other creator's characters, mascots, art or formats; no stock robots or glowing brains.
- **You post.** The skill prepares everything and never posts for you.

## Contributing

New themes, motion helpers, hook patterns and languages are very welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[Apache-2.0](LICENSE). Bundled fonts are under the SIL Open Font License. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for those and the tools the skill calls (HyperFrames, GSAP, Kokoro). This is an unaffiliated fan-named project.

*El Psy Kongroo.*
