# Building the video: voice → captions → scenes → check → render

Run HyperFrames commands from inside `videos/<NNN>-<slug>/video/`. `HF` below means the HyperFrames CLI:
```bash
HF="npx -y hyperframes@0.10"        # Apache-2.0; the first run downloads it (and a Chrome for rendering)
```
If the HyperFrames agent skills are installed, their launcher works too. For anything not covered here, see the HyperFrames docs (https://hyperframes.heygen.com).

## Contents
1. Voice
2. Transcript and captions
3. Build the scenes
4. Sound
5. Check
6. Render and verify
7. Gotchas and accepted warnings

---

## 1. Voice

Use **one voice for every video** of a channel: the one in `reading-steiner.json` → `voice`. If it's not set, make the hook line in 2–3 candidate voices, let the user pick once, and save the pick.

The video always plays `video/assets/vo.wav` (or `vo.mp3`). Any source works:

**A. Kokoro, local and free (default).** Runs offline through `HF tts`, the same every time, and the audio is yours to use commercially (Kokoro-82M is Apache-2.0). One-time setup:
```bash
python -m venv .venv-tts && .venv-tts/Scripts/python -m pip install kokoro-onnx soundfile     # macOS/Linux: .venv-tts/bin/python
export HYPERFRAMES_PYTHON="$PWD/.venv-tts/Scripts/python"                                     # point HyperFrames at it
```
Then, from `video/`:
```bash
HF tts --text-file ../tts.txt --voice af_heart --speed 0.9 -o assets/vo.wav
```
- `../tts.txt` is the script lines in order, one per line. Respell only for pronunciation here (`G P Us`, `Laura` for LoRA, `K V cache`); captions keep the script's spelling.
- Voices: `HF tts --list`. Calm narrators: `af_heart`, `am_michael`, `am_adam`, `bm_george`, `bf_emma`. Non-English voices pick their language from the prefix; pass `--lang` to override (a Hindi voice reading English needs `--lang en-us`).
- Speed: ~0.85–0.95 gives the 145–160 wpm teacher pace for most voices.

**B. ElevenLabs** (more natural; costs credits; the free plan is non-commercial and requires crediting "elevenlabs.io" in the post).
- If an ElevenLabs connector is available: check usage first (about 1 credit per character), generate **once** with `generations_count: 1`, never retry a paid generation automatically, then download the file to `assets/vo.mp3`. Keep a dedicated "flow"/project id in `reading-steiner.json` → `voice.flow` if the connector uses one.
- Otherwise use their API with the user's key from an environment variable (`ELEVENLABS_API_KEY`). Never ask the user to paste a key into the chat.
- Send the script text itself, not `tts.txt`: ElevenLabs reads "GPUs" or "LoRA" correctly, and Kokoro respellings make it worse.

**C. Any other TTS** (OpenAI, Azure, Google, Piper, …): produce one file of the whole script and save it as `assets/vo.wav` or `vo.mp3`.

**D. The user's own voice:** they read the script and drop the file at `assets/vo.wav`. Best for trust and for languages TTS handles badly.

Convert or speed-adjust with ffmpeg (keeps pitch): `ffmpeg -y -i assets/vo.mp3 -filter:a atempo=1.05 assets/vo.wav`.

**Listen-check by transcript:** if a line is missing, mispronounced or garbled, fix the text and regenerate. Never patch timing around a bad take.

## 2. Transcript and captions

```bash
HF transcribe assets/vo.wav --dir . --language en                       # writes transcript.json (word timestamps)
node <skill>/scripts/make-captions.mjs --video .. --apply
```
- Transcription uses Parakeet when installed (`HF models install parakeet`, more accurate), else whisper.
- `make-captions.mjs` aligns the transcript to the **Script** table in `script.md`, so captions use the script's spelling and the voice's timing. It writes `captions.js`, sets every `<section id="sNN">` to start at the first word of its lines (`data-lines="a-b"`), sets the root duration (last word + 0.5 s + the end card), and adds the `<audio id="vo">` element.
- It prints the pace in wpm and each line's start time. Target 145–160 wpm; outside 140–165, change the voice speed and regenerate, and save the new speed to the profile.
- It warns when the audio and the script disagree a lot: usually the wrong script or a bad take.
- Re-run it whenever the voice or the script changes. It's idempotent.

## 3. Build the scenes

1. Replace the skeleton scenes in `video/index.html` with one `<section id="sNN" class="clip scene" data-lines="a-b" data-bg="<field>" data-tx="<transition>" data-start="0" data-duration="1" data-track-index="1">` per storyboard chapter (`design-system.md` §4). Then re-run `make-captions.mjs --apply` so the sections get real timings.
2. Fill each chapter: echo word, headline (one `.hl` word), stage elements, an optional kicker and note, using the components (`design-system.md` §3). Lay elements out with absolute `left` / `top` in the 1080 × 1920 frame.
3. In the script block, animate each chapter with the `RS` helpers (`design-system.md` §6), timed to spoken words: `RS.W("bounces", T("s03"))`, `RS.L(5)`. Start motion within 0.4 s of each chapter start and keep something moving every 2–4 s.
4. The hook's headline and first visual have no entrance: they're on screen at 0.0 s.
5. Don't call `RS.bg` yourself: `data-bg` / `data-tx` + `RS.finish()` handle fields and transitions. `RS.finish()` is the last call.
6. Keep all scenes in `index.html` rather than sub-compositions: `rs.js` drives one root timeline, and sub-composition timelines can't reach host elements.

## 4. Sound

- **Voice** at `data-volume="1"`.
- **Music bed** (optional): the same family in every video, from `reading-steiner.json` → `music`. Put it at `video/assets/bed.mp3` and pass `--bed assets/bed.mp3 --bed-volume 0.08` (about −22 dB) to `make-captions.mjs`. Only use music the user has the rights to.
- **Sound effects** (optional, small and physical: a pencil tick on a draw-on, a soft click on a press): extra `<audio id="sfx-…">` elements at the move's time. No whooshes, risers or bass drops.

## 5. Check

```bash
HF check --safe-zone reels                 # or shorts / tiktok: lint, runtime, layout, motion, contrast, audio
HF snapshot --review -o ../out/review      # every scene settled + a 5-frame strip around every cut
```
Read `review-beats-*.jpg` against the frame checklist (`design-system.md` §10) and every `review-seam-NN.jpg`: the middle frame of each strip must be a solid colour field plus the header and captions. Fix every error, and every warning that isn't on the accepted list in §7.

## 6. Render and verify

```bash
HF render -q delivery -o ../out/video.mp4
ffmpeg -loglevel error -y -ss 12 -i ../out/video.mp4 -frames:v 1 ../out/check-12.png        # a few mid-video times
ffmpeg -loglevel error -y -sseof -0.1 -i ../out/video.mp4 -frames:v 1 ../out/check-last.png  # the end card
ffprobe -v error -show_entries format=duration:stream=codec_type -of compact ../out/video.mp4
```
Look at the extracted frames, not the snapshots: the fonts must be the theme's. The duration must match the root `data-duration`, and there must be an audio stream.

## 7. Gotchas and accepted warnings

| Symptom | Cause / fix |
|---|---|
| The render shows Times or Courier while the snapshot looks right | Fonts weren't loaded from files. Keep `assets/fonts/*.woff2` and the `@font-face` rules in `theme.css`; never rely on installed fonts |
| A stroke never appears | CSS `stroke-dasharray` overrode the attribute. Remove it from CSS |
| An SVG group is offset by about its own size | GSAP x/y on an SVG `<g>`. Use attribute transforms |
| `render --start` makes no file | Under `--quiet` it fails silently without `--end`. Pass both, then check the file exists |
| A silent render | The `<audio>` has no `id`, or the file path is wrong (`make-captions` warns) |
| `multiple_root_compositions` | One root per project; that's why `video/` and `cover/` are separate projects |
| An element jumps to the top-left during a shake | Something shook with `left` / `top`. `RS.shake` uses margins |
| Old and new headline overlap during a swap | The new one wasn't hidden as a block. Use `RS.headIn` |
| A colour flash at a cut | `RS.bg` called outside a transition, or a cover that ends before the boundary. Check the seam strip |
| `RS.W: "word" is not spoken` in the console | A typo, or the word comes before `after`. Fix the word or the time |
| `deprecated_data_end` | Don't put `data-end` on `#root`; the end-card length lives in `data-end-card` |

**Accepted warnings** (by design; don't spend time on them):
- `timeline_track_too_dense`, `nested_structure_needs_subcomposition`, `composition_file_too_large`: one root timeline drives every scene (§3).
- `line_unread` on **caption** groups: captions follow the voice, not a reading speed. (`line_unread` on your own labels is real: show them longer.)
- `outside_safe_zone` (bottom edge) on **caption** groups that wrap to two lines: the caption band sits just below HyperFrames' strict safe area by design (`design-system.md` §8 explains it, and how to move it with `--cap-top`). The same warning on anything else is real: move it.
- `content_overlap` / `text_occluded` on elements you overlap on purpose (a sticker wall, a mark slammed over a word): add `data-layout-allow-overlap` to those elements.
- Overlaps reported only during the 0.5 s around a cut: the transition covers are doing their job.
