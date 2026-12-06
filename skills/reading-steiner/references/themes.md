# Themes

A theme is one JSON file that sets the look: four fonts, the paper/card tokens, and 3–6 colour fields. Layout, components, transitions and motion stay the same in every theme, so any storyboard works in any theme.

## Contents
1. Built-in themes
2. Choosing one
3. The theme file
4. Making your own
5. Switching a video's theme

---

## 1. Built-in themes (`assets/themes/`)

| Theme | Feel | Fields (in order) | Fonts |
|---|---|---|---|
| `bold-blocks` | loud neo-brutalist poster: saturated fields, condensed uppercase, hard shadows | cream · blue · lemon · ink · orange | Anton · Space Grotesk · Caveat · JetBrains Mono |
| `chalkboard` | calm classroom: board green and slate, chalk-yellow highlighter | board · chalk · slate · clay · sage | Anton · Inter · Caveat · JetBrains Mono |
| `editorial` | magazine explainer: big serif, warm paper, one red accent, thin borders | paper · navy · sand · ink · red | EB Garamond · Inter · Caveat · JetBrains Mono |

## 2. Choosing one

- **bold-blocks** for tech, science "whoa" facts, anything aimed at teens and students. The default.
- **chalkboard** for maths, physics, history: subjects that want to feel like a good teacher, not an ad.
- **editorial** for finance, economics, culture and news explainers, where seriousness helps trust.

Use one theme per channel. Consistency is what makes a profile grid recognisable.

## 3. The theme file

```json
{
  "name": "my-theme",
  "label": "My Theme",
  "description": "One sentence on the feel.",
  "fonts": {
    "display": { "family": "Anton", "files": { "400": "Anton-400.woff2" } },
    "sans":    { "family": "Inter", "files": { "400": "Inter-400.woff2", "700": "Inter-700.woff2" } },
    "hand":    { "family": "Caveat", "files": { "700": "Caveat-700.woff2" } },
    "mono":    { "family": "JetBrains Mono", "files": { "400": "JetBrainsMono-400.woff2", "700": "JetBrainsMono-700.woff2" } }
  },
  "tokens": {
    "card": "#fffdf7", "cardText": "#111014", "line": "#111014",
    "radius": 28, "border": 6,
    "displayWeight": 400, "displayCase": "uppercase", "displayScale": 1,
    "grain": 0.16, "vignette": 0.22
  },
  "fields": {
    "cream": { "role": "the hook, the recap, the default",
               "bg": "#f5f1e6", "fg": "#111014", "sub": "#5e5a52", "acc": "#ff5a1f", "accInk": "#111014",
               "alt": "#2f4bff", "shadow": "#111014", "dot": "rgba(17,16,20,0.10)" }
  },
  "order": ["cream"],
  "endField": "cream"
}
```

| Key | Meaning |
|---|---|
| `fonts.<role>.files` | weight → woff2 file name. Every role needs at least one file; sans needs 400 and 700, hand needs 700 |
| `tokens.card` / `cardText` / `line` | card paper colour, text on cards, borders and keycap bases |
| `tokens.radius` / `border` | card corner radius and border width in px (chips, stickers and keys derive from them) |
| `tokens.displayWeight` / `displayCase` / `displayScale` | the display font's weight, `uppercase` or `none`, and a size multiplier (wide fonts want ~0.9) |
| `tokens.grain` / `vignette` | film grain opacity (0–0.25) and vignette darkness (0–0.35) |
| `fields.<name>` | a colour field. Names are lower-case; they're what storyboards and `data-bg` use |
| `fields.*.bg` / `fg` / `sub` | background, main text, muted text |
| `fields.*.acc` / `accInk` | the highlighter / active caption word, and the text drawn on it |
| `fields.*.alt` | a second accent (slab transitions, diagram strokes) |
| `fields.*.shadow` / `dot` | card shadow colour on this field, and the dot-grid colour (use rgba) |
| `order` | the field order: the first is the hook field; covers rotate through them by video number |
| `endField` | the field the end card sits on |

## 4. Making your own

1. Copy a built-in theme to `<workspace>/themes/<name>.json` and rename it.
2. Put any new fonts next to it in `<workspace>/themes/fonts/` as `.woff2`. Only use fonts whose licence allows embedding in videos (SIL OFL fonts from Google Fonts are safe).
3. Check every field for contrast: `fg` on `bg`, `accInk` on `acc` and `sub` on `bg` should all reach at least 4.5 : 1 (3 : 1 for the 76 px captions and display type). `check` reports contrast problems on rendered frames.
4. Keep the field roles: one calm default field for the hook, one clearly different field for questions, one for steps, one dark field for "inside", one warm field for problems.
5. Use it: `"theme": "<name>"` in `reading-steiner.json`, or `--theme <name>` (or a path) on `new-video.mjs`.

If a theme is good, contribute it back (see the repository's CONTRIBUTING.md).

## 5. Switching a video's theme

```bash
node <skill>/scripts/set-theme.mjs --video videos/004-why-the-sky-is-blue --theme chalkboard
node <skill>/scripts/set-theme.mjs --list
```
It rewrites `theme.css` / `theme.js` in `video/` and `cover/`, copies the fonts, and maps each scene's `data-bg` to the new theme by position in `order`. Then update the field names in the storyboard, re-check, and look at the frames: a field that worked as a "problem" colour in one theme may need a different slot in another.
