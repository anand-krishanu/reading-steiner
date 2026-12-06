#!/usr/bin/env node
// Scaffold a new video project from the reading-steiner templates.
//
//   node <skill>/scripts/new-video.mjs --slug why-the-sky-is-blue --title "Why the sky is blue"
//        [--num 7] [--series 4/30 [--series-label Day] | --tag "deep dive" | --no-header]
//        [--theme bold-blocks|chalkboard|editorial|<path.json>] [--next "How rainbows form"] [--next-label next]
//        [--cover "Why the sky is [blue]"] [--cover-bg <field>] [--cover-echo BLUE] [--cover-hero "sunlight"]
//        [--cover-stickers "Scattering,Air,Red sunsets"] [--cover-mark "?"] [--cover-note "it's not the ocean!"]
//        [--brand "Your [Channel]"] [--handle @you] [--sting path/to/sting.mp4] [--lang en] [--dir videos] [--force]
//
// Run it from your workspace root (the folder that holds reading-steiner.json, if you made one).
// Values you leave out come from reading-steiner.json, then from built-in defaults.
// Creates <dir>/<NNN>-<slug>/{script.md, post.md, video/, cover/, out/} and adds a row to <dir>/index.md.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { SKILL, loadTheme, applyTheme } from "./lib/theme.mjs";

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf("--" + k); return i >= 0 && args[i + 1] != null && !args[i + 1].startsWith("--") ? args[i + 1] : d; };
const flag = (k) => args.includes("--" + k);
const WS = path.resolve(opt("root", process.cwd()));
const cfgPath = path.join(WS, "reading-steiner.json");
const cfg = fs.existsSync(cfgPath) ? JSON.parse(fs.readFileSync(cfgPath, "utf8")) : {};

const slug = opt("slug");
if (!slug || !/^[a-z0-9][a-z0-9-]*$/.test(slug)) {
  console.error('usage: new-video.mjs --slug <lower-case-slug> --title "<title>" [options]   (see the header of this file)');
  process.exit(2);
}
const title = opt("title", slug.replace(/-/g, " "));
const VIDEOS = path.resolve(WS, opt("dir", cfg.videosDir || "videos"));
const idx = path.join(VIDEOS, "index.md");

// number: --num, else one more than the highest in index.md
let num = Number(opt("num", 0));
if (!num) {
  const used = fs.existsSync(idx) ? [...fs.readFileSync(idx, "utf8").matchAll(/^\|\s*(\d{3,})\s*\|/gm)].map((m) => Number(m[1])) : [];
  num = (used.length ? Math.max(...used) : 0) + 1;
}
const NNN = String(num).padStart(3, "0");
const dir = path.join(VIDEOS, `${NNN}-${slug}`);
if (fs.existsSync(dir) && !flag("force")) { console.error(`exists: ${dir} (resume it instead, or pass --force)`); process.exit(1); }

const theme = loadTheme(opt("theme", cfg.theme || "bold-blocks"), WS);
const order = theme.order || Object.keys(theme.fields);
const series = opt("series", "");
const seriesLabel = opt("series-label", cfg.series?.label || "Part");
const tag = series ? "" : opt("tag", "");
const header = flag("no-header") ? "off" : "on";
const lang = opt("lang", cfg.language || "en");
const next = opt("next", "");
const nextLabel = opt("next-label", series ? "next up" : "next");
const brand = opt("brand", cfg.brand || "");
const handle = opt("handle", cfg.handle || "");
const sting = opt("sting", cfg.end?.sting || "");

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
// "Why the sky is [blue]" → the bracketed word gets the highlighter
const markup = (s) => esc(s).replace(/\[([^\]]+)\]/g, '<span class="hl"><span class="hlbg"></span><span class="hlt">$1</span></span>');
const pad2 = (n) => String(n).padStart(2, "0");

// end card: your sting video, or the built-in brand card
fs.mkdirSync(path.join(dir, "video", "assets"), { recursive: true });
let endHtml, endDur;
if (sting) {
  const src = path.resolve(WS, sting);
  fs.copyFileSync(src, path.join(dir, "video", "assets", "sting.mp4"));
  try { endDur = +Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", src]).toString().trim()).toFixed(2); } catch { endDur = 4.6; }
  endHtml = `<video id="end" class="clip" src="assets/sting.mp4" muted playsinline data-start="20" data-duration="${endDur}" data-span="end" data-track-index="9"></video>`;
} else {
  endDur = 3.5;
  const b = brand || "Thanks for [watching]";
  endHtml = `<div id="end" class="clip" data-start="20" data-duration="${endDur}" data-span="end" data-track-index="9"><div class="endbox"><div class="brand">${markup(b)}</div>${handle ? `<div class="handle">${esc(handle)}</div>` : ""}</div></div>`;
}

const coverBg = opt("cover-bg", order[(num - 1) % order.length]);
const coverText = opt("cover", title);
const coverEcho = opt("cover-echo", (coverText.replace(/[[\]]/g, "").split(/[\s:]+/).filter((w) => w.length > 3).pop() || title).toUpperCase());
const stickers = opt("cover-stickers", "").split(",").map((s) => s.trim()).filter(Boolean);
let coverNum = "";
if (header !== "off") {
  if (series) { const [k, n] = series.split("/").map(Number); coverNum = `${esc(seriesLabel)} ${pad2(k)}<span class="of">/${pad2(n)}</span>`; }
  else coverNum = `#${NNN}`;
}

const vars = {
  "{{TITLE}}": esc(`#${NNN} ${title}`),
  "{{LANG}}": esc(lang),
  "{{NUM}}": String(num),
  "{{SERIES}}": esc(series),
  "{{SERIES_LABEL}}": esc(seriesLabel),
  "{{TAG}}": esc(tag),
  "{{HEADER}}": header,
  "{{END_DUR}}": String(endDur),
  "{{TOTAL}}": String(+(20 + endDur).toFixed(2)),
  "{{END_HTML}}": endHtml,
  "{{NEXT_HTML}}": next ? `${esc(nextLabel)} →<br /><b>${esc(next)}</b>` : "",
  "{{F1}}": order[0], "{{F2}}": order[1 % order.length], "{{F3}}": order[2 % order.length], "{{F4}}": order[3 % order.length], "{{F5}}": order[4 % order.length],
  "{{COVER_BG}}": coverBg,
  "{{COVER_NUM}}": coverNum,
  "{{COVER_TITLE_HTML}}": markup(coverText),
  "{{COVER_ECHO}}": esc(coverEcho),
  "{{COVER_HERO}}": esc(opt("cover-hero", "")),
  "{{COVER_MARK}}": esc(opt("cover-mark", "")),
  "{{COVER_NOTE}}": esc(opt("cover-note", "")),
};
for (let i = 1; i <= 5; i++) vars[`{{STK${i}}}`] = esc(stickers[i - 1] || "");
// the big mark sits right of the title: it only has room next to a short title (two short lines)
if (opt("cover-mark") && coverText.replace(/[\[\]]/g, "").length > 12)
  console.warn(`note: --cover-mark sits next to the title and may cover "${coverText}". Check the cover snapshot; drop the mark or shorten the title if they overlap.`);
const fill = (s) => Object.entries(vars).reduce((a, [k, v]) => a.split(k).join(v), s);

const T = path.join(SKILL, "assets");
const put = (src, dst) => fs.writeFileSync(dst, fill(fs.readFileSync(src, "utf8")));
// video project
put(path.join(T, "video-template", "index.html"), path.join(dir, "video", "index.html"));
fs.copyFileSync(path.join(T, "video-template", "rs.css"), path.join(dir, "video", "rs.css"));
fs.copyFileSync(path.join(T, "video-template", "rs.js"), path.join(dir, "video", "rs.js"));
fs.writeFileSync(path.join(dir, "video", "captions.js"), "// run make-captions.mjs after the voiceover\nwindow.RS_CAPTIONS = [];\nwindow.RS_LINES = [];\n");
applyTheme(theme, path.join(dir, "video"), order[0]);
// cover project (a separate one-frame HyperFrames project)
fs.mkdirSync(path.join(dir, "cover"), { recursive: true });
put(path.join(T, "cover-template", "index.html"), path.join(dir, "cover", "index.html"));
fs.copyFileSync(path.join(T, "video-template", "rs.css"), path.join(dir, "cover", "rs.css"));
applyTheme(theme, path.join(dir, "cover"), coverBg);
fs.mkdirSync(path.join(dir, "out"), { recursive: true });

const slot = series ? `${seriesLabel} ${series}` : tag ? `#${NNN} · ${tag}` : `#${NNN}`;
const fieldList = order.map((n) => `\`${n}\` (${theme.fields[n].role || "any"})`).join(" · ");
fs.writeFileSync(path.join(dir, "script.md"), `# #${NNN} · ${title}

**Slot:** ${slot} · **Theme:** ${theme.name} · **Length tier:** ${cfg.length || "lesson"} · **Audience:** ${cfg.audience || "complete beginners"}
**Keyword phrase (caption line 1 / spoken early):**
**Next:** ${next || "(none)"}
**Analogy:**

## Hooks
| # | Hook (pattern) | Stop | Gap | Concrete | Total |
|---|---|---|---|---|---|
| 1 |  |  |  |  |  |
| 2 |  |  |  |  |  |
| 3 |  |  |  |  |  |
Highlight word: · On-screen: · First visual:

## Script  (0 words · ~0 s at 150 wpm)
| # | Line | Words |
|---|---|---|
| 1 |  |  |

## Storyboard
Colour fields in this theme: ${fieldList}
| Ch | Lines | Colour | In | Headline | Beats | Echo |
|---|---|---|---|---|---|---|
| s01 | 1-2 | ${order[0]} | — |  |  |  |

## Simplifications


## Sources
`);
fs.writeFileSync(path.join(dir, "post.md"), `# Post: #${NNN} ${title}

## Caption
(line 1 = the keyword phrase)

## Hashtags (max 5)

## Alt text

## Pinned comment

## Alternative hooks (for trial posts)
`);

// the registry
fs.mkdirSync(VIDEOS, { recursive: true });
if (!fs.existsSync(idx)) fs.writeFileSync(idx, `# Videos

One row per video. \`#\` is the global number and never resets. Slot is the series position or the tag.
Status: scaffolded → scripted → approved → voiced → built → rendered → posted.

| # | Slot | Title | Folder | Status | Length | Words | Posted | Notes |
|---|---|---|---|---|---|---|---|---|
`);
const row = `| ${NNN} | ${slot} | ${title} | ${path.relative(WS, dir).split(path.sep).join("/")} | scaffolded |  |  |  |  |\n`;
if (!fs.readFileSync(idx, "utf8").includes(`| ${NNN} |`)) fs.appendFileSync(idx, row);

console.log(`created ${path.relative(WS, dir) || dir}  (${slot}, theme ${theme.name}, ${sting ? "sting end card" : "built-in end card"} ${endDur} s)`);
