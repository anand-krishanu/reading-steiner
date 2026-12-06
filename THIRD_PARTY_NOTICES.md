# Third-party notices

Reading Steiner's own code, templates and docs are under the Apache License 2.0 (`LICENSE`). It bundles, loads or calls the following third-party work.

## Bundled in this repository

**Fonts** in `skills/reading-steiner/assets/fonts/`. All are under the SIL Open Font License 1.1; each licence file sits next to the fonts. They are WOFF2 builds of the Google Fonts releases and cover Latin scripts. The OFL allows bundling and embedding the fonts in videos; the fonts may not be sold on their own.

| Font | Files | Copyright | Licence file |
|---|---|---|---|
| Anton | `Anton-400.woff2` | 2020 The Anton Project Authors | `OFL-anton.txt` |
| Space Grotesk | `SpaceGrotesk-400/700.woff2` | 2020 The Space Grotesk Project Authors | `OFL-spacegrotesk.txt` |
| Caveat | `Caveat-700.woff2` | 2014 The Caveat Project Authors | `OFL-caveat.txt` |
| JetBrains Mono | `JetBrainsMono-400/700.woff2` | 2020 The JetBrains Mono Project Authors | `OFL-jetbrainsmono.txt` |
| Inter | `Inter-400/700.woff2` | 2020 The Inter Project Authors | `OFL-inter.txt` |
| EB Garamond | `EBGaramond-400/700.woff2` | 2017 The EB Garamond Project Authors | `OFL-ebgaramond.txt` |

**The example voiceover** in `examples/why-the-sky-is-blue/video/assets/` was generated with the Kokoro-82M model (Apache-2.0) and is released with this repository under Apache-2.0.

## Loaded or run at build time (not redistributed here)

| Project | How it's used | Licence |
|---|---|---|
| [GSAP](https://gsap.com) 3.15 | loaded from the jsDelivr CDN by the video and cover templates | GSAP Standard "No Charge" License (https://gsap.com/standard-license) |
| [HyperFrames](https://hyperframes.heygen.com) | the HTML-to-video CLI (`npx hyperframes`): check, snapshot, render, tts, transcribe | Apache-2.0 |
| [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) via [kokoro-onnx](https://github.com/thewh1teagle/kokoro-onnx) | the optional free local voice | Apache-2.0 (model), MIT (kokoro-onnx) |
| Speech-to-text models used by `hyperframes transcribe` (Parakeet or Whisper) | word timestamps for captions | see each model's licence |
| [FFmpeg](https://ffmpeg.org) | frame extraction, audio conversion | LGPL/GPL, installed by the user |

Voices and music the user brings (ElevenLabs, other TTS, a music bed) are under their own terms. Check them before publishing; some free plans require a credit line or forbid commercial use.

## Trademarks

"Steins;Gate" and "Reading Steiner" are references to the visual novel and anime by MAGES./Nitroplus. This project is a fan-named, unaffiliated tool and uses no artwork, characters or assets from that work.
