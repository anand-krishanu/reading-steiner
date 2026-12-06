# Example: why the sky is blue

A complete short-tier video (41 s, theme `bold-blocks`, standalone #001) made with the skill, end to end. Use it to see what each stage produces, or as a test bed when you change the engine or templates.

| File | Stage |
|---|---|
| `script.md` | 1–2: three scored hooks, the 98-word script, the storyboard, simplifications and sources |
| `tts.txt` | 3: the text sent to the voice (same as the script; "colour" spelled for TTS) |
| `video/assets/vo.mp3` | 3: Kokoro `af_heart` at speed 0.85, 157 wpm |
| `video/transcript.json`, `video/captions.js` | 3: word timestamps and the karaoke caption groups |
| `video/index.html` | 4: the four scenes and their motion, each beat tied to a spoken word |
| `cover/index.html` | 7: the cover, with the scattering diagram as the hero art |
| `post.md` | 7: caption, hashtags, alt text, pinned comment, alternative hooks |

Renders aren't committed. To make them (from this folder):

```bash
cd video
npx -y hyperframes@0.10 check --safe-zone reels
npx -y hyperframes@0.10 render -q delivery -o ../out/video.mp4
cd ../cover
npx -y hyperframes@0.10 snapshot --at 0.5 -o ../out/cover-snap
```

To rebuild the voice and timings from scratch (needs the Kokoro setup in `references/build.md` §1):

```bash
cd video
npx -y hyperframes@0.10 tts --text-file ../tts.txt --voice af_heart --speed 0.85 -o assets/vo.wav
npx -y hyperframes@0.10 transcribe assets/vo.wav --dir . --language en
node ../../../skills/reading-steiner/scripts/make-captions.mjs --video .. --apply
```
(`make-captions.mjs` picks `assets/vo.wav` over `vo.mp3` when both exist.)

Expected `check` warnings, all on the accepted list in `references/build.md` §7: `timeline_track_too_dense`, `nested_structure_needs_subcomposition`, `line_unread` and `outside_safe_zone` on caption groups.
