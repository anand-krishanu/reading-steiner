# Contributing

Thanks for helping. Reading Steiner is an [Agent Skill](https://agentskills.io): most of it is Markdown that an AI agent reads, plus a small motion engine and a few Node scripts. Good contributions make the *videos* better, so please show a frame or a clip with your change.

## Ways to help

- **Themes.** A new `assets/themes/<name>.json`, with any new fonts as `.woff2` plus their licence file. Fonts must allow embedding (SIL OFL is ideal). Check contrast as described in `references/themes.md` §4, and attach a contact sheet of one video rendered in your theme.
- **Motion helpers.** A move that's missing from `rs.js`. It must be seek-safe (built on the one GSAP root timeline, no `setTimeout`, no randomness without a fixed seed), use the theme variables rather than fixed colours, and get a row in the API table in `references/design-system.md` §6.
- **Script craft.** Better hook patterns, teaching rules or worked examples in `references/lesson-script.md`. Examples must be factually correct and cite a source.
- **Languages.** Fonts and notes for scripts other than Latin, and caption handling for languages written without spaces.
- **Bugs.** Open an issue with the command you ran, the output, your OS and `node scripts/doctor.mjs` output.

## Ground rules

- Keep `SKILL.md` short (under 500 lines). Detail goes in `references/`, linked from `SKILL.md`.
- Keep the skill topic-neutral and brand-neutral: no channel names, handles or personal settings in the skill. Those belong in a user's `reading-steiner.json`.
- Original work only. Don't add characters, mascots, artwork or formats copied from other creators.
- Don't commit renders (`out/`), virtual environments, API keys or `.env` files.
- The scripts use only Node's standard library. Please don't add npm dependencies.

## Testing a change

```bash
node skills/reading-steiner/scripts/doctor.mjs
mkdir -p /tmp/rs-test && cd /tmp/rs-test
node <repo>/skills/reading-steiner/scripts/new-video.mjs --slug demo --title "Demo" --theme bold-blocks
cd videos/001-demo/video
npx -y hyperframes@0.10 check --safe-zone reels
npx -y hyperframes@0.10 snapshot --review -o ../out/review
```
For engine or template changes, also rebuild `examples/why-the-sky-is-blue` (its `README.md` has the commands) and look at the seam strips.

## Pull requests

One topic per pull request, with a short description of what changed in the videos and why. By contributing you agree that your contribution is licensed under the Apache License 2.0.
