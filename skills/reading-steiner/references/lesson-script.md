# Writing the lesson script

Write for **a complete beginner** unless the profile says otherwise: a school student, a parent, someone from a different field. Sound like a friendly teacher standing next to them, not a narrator reading a documentary. The test: after one watch, could a 15-year-old repeat the idea to a friend? If not, the script failed, however clever it sounds.

## Contents
1. Length tiers
2. The lesson arc
3. Teach-like-a-friend rules
4. Words to use and avoid
5. The hook (and endings)
6. Chapters and the storyboard
7. The accuracy pass
8. `script.md` template
9. Worked example
10. Other languages

---

## 1. Length tiers

Pick the tier from `reading-steiner.json` → `length`, or from what the user asked for.

| Tier | Spoken | Words (at ~150 wpm) | Chapters | Arc |
|---|---|---|---|---|
| `short` | 30–45 s | 75–110 | 3–4 | hook → picture → 2–3 steps → payoff |
| `explainer` | 55–65 s | 140–165 | 4–6 | hook → promise → picture → steps → payoff |
| `lesson` | 85–95 s | 210–240 | 6–9 | hook → promise → picture → steps → recap → exit |

Count the words and write the count in `script.md`. Over? Cut a whole step rather than squeezing every sentence. Under? Add an example, never filler.

Pace is a slow teacher pace, **145–160 wpm** (`pace_wpm` in the profile). `make-captions.mjs` prints the measured pace after the voiceover.

## 2. The lesson arc

```
HOOK       1–2 lines   The situation, on screen and spoken at second 0 (§5).
PROMISE    1–2 lines   The question we'll answer, and that we'll go slowly: "Let's slow it down, one step at a time."
PICTURE    2–4 lines   One everyday analogy the whole video hangs on (a hill, a recipe, a dark staircase, a crowded room).
STEPS      3–14 lines  The mechanism as numbered steps. Each step causes the next ("and then what?"). Name a term only AFTER showing the thing.
RECAP      2–3 lines   "So, quick recap." The whole idea again in one breath, with the analogy and the terms. (lesson tier; optional in short ones)
EXIT       1 line      Series: "Next: <the next topic as a curiosity line>." Standalone: end on the recap, or loop back to the hook.
```

The steps are a **chain, never a list**: if two lines could swap places, rewrite them.

## 3. Teach-like-a-friend rules

- **6–12 words a sentence.** One idea per sentence. A punchy 2–5 word line ("That's it." / "Here's the problem.") at most one in three.
- **Plain words first, the term second.** Explain the thing in everyday words, show it, *then* name it: "That slope has a name. We call it the gradient."
- **One analogy per concept**, from daily life (kitchen, sport, school, phone, traffic, stairs). Keep it for the whole video. Don't switch pictures halfway.
- **Signpost out loud:** "Step one…", "Here's the problem.", "So, quick recap."
- **Repeat key words.** Say "scattering" five times rather than "scattering / bouncing / deflection". Synonyms confuse beginners.
- **At most two new terms per video**, each said at least three times.
- **Talk to the viewer:** "you", "we", "let's", "imagine". Present tense.
- **Concrete examples with real things.** "Blue light bounces off air molecules" beats "short wavelengths undergo elastic scattering".
- **Simple spoken numbers:** "about a thousand", "three seconds". No decimals unless the decimal is the point.
- **Muted test:** each sentence makes sense read alone as a caption.
- **Read-aloud test:** read it out loud slowly. Wherever you stumble or need a breath mid-sentence, cut the sentence in two.

## 4. Words to use and avoid

**Use:** plain verbs (cuts, picks, bounces, checks, adds, guesses, scores) and physical pictures (hill, pile, knob, stairs, pieces, boxes).

**Avoid:**
- Jargon before its picture. Every subject has its own list (biology: "osmosis", finance: "liquidity", AI: "embedding"). Allowed once the viewer has seen the thing and heard it in plain words.
- Hype: insane, mind-blowing, crazy, game-changer, revolutionary, magic, "you won't believe".
- Filler: basically, essentially, in simple terms, so yeah, let's dive in, in this video.
- False personification: "the cell wants", "the market thinks", "the AI understands you". Mechanical verbs are fine.
- Stacked jargon: three technical nouns in a row.
- Rhetorical questions in the hook. Questions are fine in the PROMISE, because the video answers them straight away.

## 5. The hook (the most important line of every video)

**Every video gets a properly worked hook, never a placeholder.** Viewers decide in under two seconds whether to keep watching. The hook is the one place the teacher speaks punchily; the slow pace starts at line 2.

**A hook is three layers that land together at 0.0 s**, all saying the same thing:
1. the **spoken** line (the first sentence of the voiceover)
2. the **on-screen** headline (≤ 3 short lines, one highlighted word)
3. the **first visual**, already on screen at frame 0

**Every hook must pass all six tests:**

| Test | Pass | Fail |
|---|---|---|
| **Scroll-stop** | The first 3 words carry tension: "You press Enter." / "Look up." | "So today…", "Let's talk about…", "Have you ever…" |
| **Concrete** | Something you can picture: a key, a hill, the sky, a coin | "Thermodynamics is the study of…" |
| **Gap** | Raises a question the viewer can only answer by watching | A complete fact with nothing left to find out |
| **Short** | ≤ 12 spoken words (two short sentences are fine) | A wind-up sentence before the point |
| **Searchable** | The topic keyword is spoken in the hook or by line 2 (within ~6 s) | The keyword first appears at second 20 |
| **True and paid off** | The video answers the hook explicitly, ideally echoed in the recap | Clickbait the video never resolves |

**Hook patterns** (write three options, each from a *different* pattern):
- **Situation POV:** "You press Enter on ChatGPT. Three seconds later, you get an answer."
- **You-are-the-thing:** "You are a raindrop. You're about to become a rainbow."
- **Myth flip:** "The sky isn't blue because of the ocean."
- **Odd concrete fact:** "Honey found in ancient tombs is still safe to eat." (only if true and sourced)
- **Failure story:** "This bridge was perfectly built. Wind still tore it apart."
- **Hidden number:** "Your heart beats about a hundred thousand times today." (only if true)
- **Stakes:** "Get this one number wrong, and the loan costs you double."
- **Secret mechanism:** "Your phone doesn't know where you are. It works it out, every second."

**Pick by scoring.** Score each option 1–5 on *Scroll-stop*, *Gap* and *Concrete* and write the scores in `script.md`. Highest total wins (max 15); on a tie, the simpler one. The runners-up go to `post.md` as alternative hooks for trial posts.

**Line 2 escalates, it doesn't repeat.** Usually it's the PROMISE.

**Highlight one word** in the on-screen hook: the word that carries the tension (Enter, ocean, wrong, double).

**Endings:**
- **Series, not the last part:** "Next: <next topic as a curiosity line>." (or "Tomorrow: …" for a daily series)
- **Standalone:** end on the recap. If the last line can lead back into the first, write it so the video loops.
- **Never** say "follow", "like", "comment" or "link in bio" aloud. Calls to action live in the caption and the pinned comment.

## 6. Chapters and the storyboard

A **chapter** is 2–4 consecutive lines that share one picture. Each chapter becomes one `<section>` (one colour field) in the video.

| Column | What to write |
|---|---|
| **Ch** | `s01`, `s02`, … |
| **Lines** | `4-5` (the script lines it covers) |
| **Colour** | a field of the theme (the scaffolded `script.md` lists them with their roles). Never the same field as the chapter before |
| **In** | `flood` · `slab` · `zoom` · `whip` · `shutter` · `cut`. Vary them: `zoom` for going inside something, `whip` for "meanwhile / next", `flood` for a reveal, `slab` for step → step |
| **Headline** | ≤ 6 words, one highlighted word. It may swap once mid-chapter when a term is named |
| **Beats** | what pops / slams / draws on, tied to a spoken word ("on 'bounces': the blue dots scatter") |
| **Echo** | the giant outline word in the bottom band (one word, usually the term) |

The hook chapter is always `s01`, in the theme's first field, with no `In`. Something new appears on screen every 2–4 s inside a chapter.

## 7. The accuracy pass

Before you show the script to the user:
1. List every factual claim. Check the ones you're not certain of: numbers, dates, names, "how X works". Prefer primary or reference sources.
2. Write one line under **Simplifications**: what you simplified and why it's still true enough.
3. No invented statistics. If a number isn't sourced, make it explicitly illustrative ("say, a thousand") or drop it.
4. Names of products, people and places must be current and correct. Don't claim internal details nobody has published.
5. Simple is not the same as wrong. An analogy must not teach something false; say where it breaks if a beginner would otherwise believe something untrue.
6. Medical, legal and financial topics: explain how something works, never tell the viewer what to do with their health, case or money.

## 8. `script.md` template

`new-video.mjs` writes this skeleton. `make-captions.mjs` reads the **Script** table, so keep its three columns.

```markdown
# #004 · Why the sky is blue

**Slot:** #004 · **Theme:** bold-blocks · **Length tier:** short · **Audience:** complete beginners
**Keyword phrase (caption line 1 / spoken early):** why is the sky blue
**Next:** How rainbows form
**Analogy:** a pinball machine full of tiny bumpers

## Hooks
| # | Hook (pattern) | Stop | Gap | Concrete | Total |
|---|---|---|---|---|---|
| 1 | "The sky isn't blue because of the ocean." (myth flip) | 5 | 4 | 4 | **13** ← picked |
| 2 | … | | | | |
| 3 | … | | | | |
Highlight word: **ocean** · On-screen: "Not the **ocean**" · First visual: a wave card crossed out under a blue sky

## Script  (98 words · ~39 s at 150 wpm)
| # | Line | Words |
|---|---|---|
| 1 | The sky isn't blue because of the ocean. | 8 |
| … | … | … |

## Storyboard
| Ch | Lines | Colour | In | Headline | Beats | Echo |
|---|---|---|---|---|---|---|
| s01 | 1-2 | cream | — | Not the **ocean** | … | OCEAN |

## Simplifications
One sentence.

## Sources
- …
```

## 9. Worked example (lesson tier)

Use it to calibrate the teacher voice and pace, not as text to reuse. 228 words, ~89 s at 154 wpm. (The `examples/` folder of the repository holds a complete short-tier video.)

**s01 · hook**
1. Every AI learns the same way: by walking downhill, blindfolded.
2. That sounds strange, so let's break it down slowly.

**s02 · the picture**
3. Imagine the AI is standing on a big hill.
4. The height of the hill is how many mistakes it makes.
5. High up means lots of mistakes. Low down means very few.
6. So the goal is simple: get to the bottom.

**s03 · the problem**
7. But here's the problem. The AI can't see the bottom.
8. It can only feel the ground right under its feet.
9. Think of walking down stairs in a dark room.
10. You feel with your foot first, then you take a step.

**s04 · steps one and two**
11. The AI does exactly the same thing.
12. Step one: it feels which way the ground slopes.
13. That slope has a name. We call it the gradient.
14. Step two: it takes one small step downhill.
15. Then it feels the slope again, and steps again.

**s05 · how big a step**
16. How big should each step be? That matters a lot.
17. Too big, and it jumps right over the bottom.
18. Too small, and it takes forever to get there.
19. This step size is called the learning rate.

**s06 · recap + exit**
20. So, quick recap.
21. The hill is mistakes. The slope is the gradient.
22. Small steps downhill, again and again, until the ground is flat.
23. That walk downhill is how an AI learns. It's called gradient descent.
24. Next: why getting every test question right can still mean failing.

Why it works: the hook is a physical image with no jargon. Line 2 promises to go slowly. One analogy (the hill) carries the whole lesson; a second everyday picture (dark stairs) explains only the "blindfolded" part. Every step is signposted. The two terms arrive after the viewer has seen the thing, and each is repeated. The recap says the whole idea again. The last line is a curiosity line, not "follow for more".

## 10. Other languages

Write the script in the language of the video (`language` in the profile). The rules hold in any language; adapt the word counts to the language's speaking rate. The pipeline matches words across scripts and accents, so captions and `RS.W()` work for any language that separates words with spaces. Languages written without spaces (Chinese, Japanese, Thai) need hand-made caption groups. The bundled fonts cover Latin scripts; for other scripts, add fonts to a custom theme (`themes.md`).
