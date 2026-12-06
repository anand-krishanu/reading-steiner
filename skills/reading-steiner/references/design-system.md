# Design system

Every frame is **full** and **flat-printed**: full-bleed colour fields, big display headlines with one highlighted word, chunky cards with hard offset shadows, a hand-written teacher's note, a giant outline word filling the lower frame, film grain on top. It should look like a designed poster that moves, never like a template.

The look (colours, fonts, radius, border) comes from the **theme** (`themes.md`). The layout, components, transitions and motion below are the same in every theme.

Values live in `assets/video-template/rs.css` (layout, components) and `rs.js` (motion). Change them there in the skill, never in one video only.

## Contents
1. Colour fields and type
2. The frame grid
3. Components
4. Scene recipe
5. Transitions
6. Motion rules and the `RS` API
7. Anti-glitch contract
8. Captions
9. End card and header
10. Frame checklist
11. Banned

---

## 1. Colour fields and type

A theme has 3–6 **colour fields**. Each chapter sits on one (`data-bg`), and the field decides every other colour in the scene: text (`--fg`), muted text (`--sub`), the highlighter and active caption word (`--acc`), text on the accent (`--acc-ink`), a second accent (`--alt`), card shadows (`--shadow`) and the dot grid (`--dot`). Cards stay paper (`--card`, `--card-text`, `--line` border) on every field.

Each field has a **role** (in the theme file and in the scaffolded `script.md`): the first field is the hook / recap / default; the others are for questions and analogies, steps, "going inside", and problems. Rules:
- A chapter never has the same field as the one before it.
- At most 3 colours visible per scene: the field, its text colour and one accent.

**Type** (four roles, shipped as `.woff2` files, never system fonts):

| Role | CSS var | Where |
|---|---|---|
| Display | `--display` | `.head` 128 px (`.md` 104, `.xl` 176), `.big` 300, `.stk`, `.echo` 470 outline. Weight, case and scale come from the theme |
| Sans | `--sans` | body, labels, captions (76), cards (52), kickers |
| Hand | `--hand` | `.note` 72, the teacher's note, one per scene at most |
| Mono | `--mono` | `.chip`, `.key`, `.typed`, numbers in timers |

## 2. The frame grid (1080 × 1920)

```
y    0–268   platform UI zone: nothing (background only)
y  268–322   #series header: series pill + progress segments, or #NNN · tag
y  340–680   HEADLINE (.head at left 72, width 936); a kicker can sit at 348 with the headline at 440
y  700–1180  STAGE: the visual (cards, chips, diagram, key, big number)
y 1220–1410  CAPTIONS (#captions, x 120–940)
y 1400–1920  ECHO band: giant outline word, decoration only
```
- Text x range: 72–1008 above y 1100; keep text inside x 120–940 below y 1100 (the platforms' right-hand buttons).
- **Fill the frame.** At any settled moment the headline zone, the stage and the echo band are all occupied. If the stage is empty for more than ~1 s, add a note, a label, or bring the next element in earlier.

## 3. Components (`rs.css`)

| Class | What | Notes |
|---|---|---|
| `.head` (`.md` `.xl`) | display headline, ≤ 6 words, ≤ 3 lines | wrap one word in `<span class="hl">` for the highlighter |
| `.hl` | the highlighter: accent block behind one word | `RS.headIn` sweeps it in; static on the hook |
| `.sub` | a line of body text, 50 px | animate with `RS.words` |
| `.kicker` (`.acc`) | rotated pill sticker ("Step 1", "Problem") | `.acc` adds a hard shadow |
| `.card` (`.acc` `.dark`) | paper card, line border, radius and hard shadow from the theme | 52 px sans |
| `.chip` (`.acc` `.sm`) | a chunky mono block: a word, a token, a value | add `<span class="eye l"></span><span class="eye r"></span>` to make it a little character |
| `.row` | a centred flex row of chips | chips inside are `position: relative` |
| `.stk` (`.acc`) | sticker: display type on a paper block | names that slam on, walls of terms |
| `.key` | keycap / button 420 × 230 with a base | `RS.press` |
| `.sbar` (`.acc`) | a bar that grows from the left | `RS.grow`: scores, comparisons, simple charts |
| `.note` (`.acc`) | hand-written teacher's note | one per scene at most |
| `.big` | 300 px display number or word | slam it, or count it |
| `.label` | small uppercase label in `--sub` | under a card or chip |
| `.echo` (`.top`) | giant outline word, 13 % opacity, drifts sideways | one per scene; write it twice ("BLUE BLUE") so the drift never shows an edge |
| `.float` | wrapper for idle motion | idle motion on the wrapper, entrances on the child |
| `svg.fill` + `.stroke` (`.thin` `.bold` `.acc` `.alt` `.line`) | full-frame SVG diagrams | draw with `RS.drawOn`; never set `stroke-dasharray` in CSS |
| `.node` | a diagram circle that lights up | `RS.light` / `RS.dim` |
| `.typed` | mono type-on with a block cursor | `RS.typeOn` |

Build pictures out of these: a sun is a circle, a molecule is a `.node`, a chart is `.sbar`s, a timeline is a `.stroke` with chips. Draw icons with SVG strokes rather than pasting stock images or emoji.

## 4. Scene recipe

```html
<section id="s03" class="clip scene" data-lines="4-5" data-bg="lemon" data-tx="slab"
         data-start="0" data-duration="1" data-track-index="1">
  <div class="echo">SCATTER SCATTER</div>                     <!-- bottom band -->
  <div class="kicker" style="left:72px;top:348px">Step 1</div>  <!-- optional sticker -->
  <div class="head" style="top:440px">Blue <span class="hl">bounces</span></div>
  … stage elements at y 700–1180 …
</section>
```
- One `<section>` per **chapter** (2–4 script lines) with `data-lines="a-b"`. `make-captions.mjs --apply` writes the real `data-start` / `data-duration`, so the placeholders don't matter.
- `data-bg` = the field; `data-tx` = how we get in (§5). Options: `data-tx-at="x,y"` (flood origin), `data-tx-origin="540px 820px"` (zoom point, e.g. the element we dive into), `data-tx-dir="right"` (slab / whip direction).
- Inside a chapter, the headline may **swap once** when the term is named (`RS.exit` the old one, `RS.headIn` the new one on the same spot).
- Every beat is tied to a **spoken word** with `RS.W("word", after)`, never to a guessed offset.
- `s01` (the hook) is fully on screen at frame 0: no entrance on its headline or first visual. Motion on top of it (a press, a counter) starts within 0.4 s.

## 5. Transitions (wired automatically by `RS.finish()`)

Every transition **fully covers the frame at the cut**, switches the colour field under the cover, then reveals the next chapter with a punch-in. The cut never lands on a readable frame. Core length 0.3–0.5 s, ending exactly at the scene boundary.

| `data-tx` | What you see | Use for |
|---|---|---|
| `flood` | two circles (new accent, then new field) burst from a point and swallow the frame | reveals, "here's the answer", the first cut after the hook |
| `slab` | three skewed slabs (alt, accent, new field) sweep across; the old scene slides away | step → step, lists |
| `zoom` | the old scene rushes into the camera (scale and blur); the new one lands from 1.35× | going *inside* something |
| `whip` | whip pan: the old scene and a slab of the new field fly sideways with motion blur | "meanwhile", "next", a change of subject |
| `shutter` | six vertical shutters close in, alternating field and accent | the end card (automatic), the recap |
| `cut` | hard cut with a punch-in | only between two chapters on the same field (rare) |

No `data-tx` means `flood` (or `cut` on the same field). The end card always gets a `shutter` into the theme's `endField` (`data-end-tx` / `data-end-bg` on `#root` to change it).

The header and captions stay on top of the covers on purpose: they're the HUD, and keeping them steady makes the cut feel deliberate.

## 6. Motion rules and the `RS` API

**Rules:** no linear easing on anything that moves (`ease: "none"` only for counters and paths); entrances animate 2–3 properties together (opacity + y + blur, or scale + rotation); multiple items stagger 0.06–0.16 s; exits are faster than entrances (0.15–0.2 s); anything on screen for more than ~2 s idles (`breathe` / `drift`); each beat is **HIT → hold → build**.

All times are global seconds. In `index.html`: `T("s03")` = scene start, `E("s03")` = scene end.

| Call | Does |
|---|---|
| `RS.L(n)` / `RS.LE(n)` | start / end time of script line n |
| `RS.W("word", after, fallback)` | when the voice says that word (first match at or after `after`); `fallback` until a voice exists |
| `RS.headIn(sel, t)` | headline words slide up out of masks, then the highlighter sweeps |
| `RS.rise(sel, t, {y, stagger, dur})` | the default entrance: opacity + y + blur (`arrive` is an alias) |
| `RS.pop(sel, t, {rot, endRot, stagger})` | sticker entrance: scale 0.4 → 1 with overshoot and a twist; `data-rot` sets the resting angle |
| `RS.slam(sel, t, {from, amp, shake})` | comes in huge and hits, then shakes the scene; returns the hit time |
| `RS.exit(sel, t, {dur})` | fast exit: up, blur, fade |
| `RS.swap(out, in, t, "pop"\|"rise")` | exit one thing and bring another in on the same spot |
| `RS.words(sel, t)` | body text rises word by word |
| `RS.highlight(sel, t)` | sweep a `.hl` block in |
| `RS.grow(sel, t, {stagger, dur})` | bars grow from the left |
| `RS.press(sel, t)` | a key or button is pushed down and springs back |
| `RS.shake(sel, t, {amp, freq, decay, dur})` | decaying camera shake (on margins, never transforms) |
| `RS.breathe(sel, t0, t1)` | idle float on a `.float` wrapper |
| `RS.drift(sel, t0, t1, dx)` | slow sideways drift (echo words) |
| `RS.drawOn(sel, t, dur)` | an SVG stroke draws on (hidden until it starts) |
| `RS.typeOn(sel, t, {step, keepCursor})` | mono type-on with a cursor |
| `RS.count(sel, from, to, t, dur, decimals, suffix)` | a number counts; returns the end time |
| `RS.pulse(path, dot, t, dur)` | a dot travels along a path |
| `RS.light(sel, t)` / `RS.dim(sel, t)` | `.node` circles fill with the accent / empty |
| `RS.bg(field, t)` | low-level field switch: **only** under a cover; transitions call it for you |
| `RS.finish()` | the last call: wires transitions, captions and the end card, registers the timeline |

## 7. Anti-glitch contract (why nothing flickers)

1. **A colour field only changes under full cover.** Transitions own `RS.bg`; never call it on an open frame.
2. **Hidden states are set at t = 0**, and later tweens use `immediateRender: false` (the helpers do both). Seeking to any frame in any order gives the same picture. Render workers seek out of order.
3. **One property of one element has one tween at a time.** Entrances on the element, idle motion on a `.float` wrapper, shake on margins, transitions on the `<section>`.
4. **No CSS transitions or animations, no `Math.random`, no `requestAnimationFrame`, no `Date`.** Everything is a function of timeline time. GSAP only.
5. **Swapped elements on the same spot** are hidden as a block until their entrance (`headIn` does this), so the old and new never overlap.
6. **SVG `<g>` moves use attribute transforms**, never GSAP x/y on a group.
7. **Review every cut:** `snapshot --review` writes a 5-frame strip around each cut (`review-seam-NN.jpg`). The middle frame must be a solid colour field plus the header and captions. Anything readable from a scene at the cut frame is a glitch.

## 8. Captions

Sans 700, 76 px, uppercase, centred in an 820 px box at y 1220. Groups of ≤ 4 words / ≤ 22 characters (`make-captions.mjs`). Each group pops in; the spoken word sits on an accent block and gets a small pop. Groups hard-swap, never crossfade. Captions take the script's spelling, so a pronunciation respelling in the TTS text never shows on screen.

The position is a trade-off. HyperFrames' Reels / Shorts safe area ends at y 1248, so two-line groups at y 1220 get an `outside_safe_zone` warning. In the app that band is normally clear (the username and post caption sit lower, the buttons sit right of x 940), and putting captions higher would squeeze the stage. If you need the strict safe area (ads, a platform that overlays more), set `#root { --cap-top: 1060px; }` in the video's `<style>` and keep the stage above y 1040.

## 9. End card and header

- **End card** (nothing is spoken): a shutter into the theme's end field, then the built-in brand card (the profile's `brand` with one highlighted word, and the `handle`) or your own sting video (`--sting`), plus the "next →" line when there is a next video.
- **Header:** a series (`--series 4/30`) shows "<label> 04/30" plus a progress bar with today's segment in the accent. A standalone video shows `#004` and an optional tag (`--tag "deep dive"`, under 16 characters). `--no-header` hides it.

## 10. Frame checklist (look at real rendered frames)

- [ ] Frame 0 already shows the hook headline, the first visual and the header.
- [ ] Every settled frame is full: headline zone, stage and echo band all occupied.
- [ ] One highlighted word per headline; ≤ 3 colours per scene.
- [ ] Text inside the platform safe area (`check --safe-zone …` has no text findings except accepted captions).
- [ ] Every cut frame is a solid field (seam strips).
- [ ] The **rendered** frames use the theme's fonts (not Times, Arial or Courier).
- [ ] Something moves at least every 2–4 s; idle elements breathe.
- [ ] What's on screen matches what's said, and both are true.

## 11. Banned

Glow, neon, lens flares, particles, gradient meshes, purple-blue "AI" gradients, stock robots, glowing brains, circuit-board wallpaper, stock photos, 3D chrome text, soft drop shadows (hard offsets only), emoji in fonts that don't ship them, linear easing on movement, crossfades between scenes, more than one teacher's note per scene, and copying another creator's characters, mascots or art.
