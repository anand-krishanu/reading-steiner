#!/usr/bin/env node
// Build karaoke captions from the voiceover transcript, using the script's own spelling,
// and (with --apply) lock every scene's timing to the voice.
//
//   node <skill>/scripts/make-captions.mjs --video videos/004-why-the-sky-is-blue [--apply]
//        [--transcript transcript.json] [--vo assets/vo.wav]
//        [--bed assets/bed.mp3 --bed-volume 0.08] [--end <seconds>] [--tail 0.5]
//        [--max-words 4] [--max-chars 22]
//
// Reads   <video>/script.md                 the "## Script" table: | # | Line | Words |
//         <video>/video/transcript.json     `hyperframes transcribe` output (word timestamps)
// Writes  <video>/video/captions.js         window.RS_CAPTIONS (groups) and window.RS_LINES (line times)
// --apply also rewrites <video>/video/index.html:
//   <section id="sNN">               data-start/data-duration = script line NN, or data-lines="a-b"
//   [data-span="all|body|end"]       whole video / before the end card / the end card
//   #root data-duration, and the <audio id="vo"> (and optional id="bed") elements.
// It is idempotent: re-run it whenever the voice or the script changes.
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf("--" + k); return i >= 0 && args[i + 1] && !args[i + 1].startsWith("--") ? args[i + 1] : d; };
const flag = (k) => args.includes("--" + k);
const proj = opt("video", opt("episode"));
if (!proj) { console.error("usage: make-captions.mjs --video <dir> [--apply]"); process.exit(2); }
const vdir = path.join(proj, "video");
const TAIL = Number(opt("tail", 0.5));
const MAX_WORDS = Number(opt("max-words", 4)), MAX_CHARS = Number(opt("max-chars", 22)); // ≤2 lines of 76 px captions in an 820 px box

// ---- script lines ----
const md = fs.readFileSync(path.join(proj, "script.md"), "utf8");
const sec = md.split(/^##\s+Script\b.*$/m)[1];
if (!sec) throw new Error("script.md has no '## Script' section");
const lines = [];
for (const row of sec.split(/^##\s/m)[0].split("\n")) {
  const m = row.match(/^\|\s*(\d+)\s*\|\s*(.+?)\s*\|(?:\s*[^|]*\|)?\s*$/);
  if (m) lines.push({ n: Number(m[1]), text: m[2].replace(/\*\*|__|`/g, "").trim() });
}
if (!lines.length) throw new Error("no rows found in the Script table");

// ---- transcript words ----
const trPath = path.resolve(vdir, opt("transcript", "transcript.json"));
const raw = JSON.parse(fs.readFileSync(trPath, "utf8"));
let tw = (Array.isArray(raw) ? raw : raw.words || raw.segments?.flatMap((s) => s.words || []) || [])
  .map((w) => ({ text: String(w.text ?? w.word ?? "").trim(), start: Number(w.start), end: Number(w.end) }))
  .filter((w) => w.text && Number.isFinite(w.start) && Number.isFinite(w.end));
if (!tw.length) throw new Error("transcript has no timed words");
if (tw[tw.length - 1].end > 1000) tw = tw.map((w) => ({ ...w, start: w.start / 1000, end: w.end / 1000 }));

// same normalisation as RS.key in rs.js: lower case, accents stripped, letters and digits of any script
const norm = (s) => String(s).toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^\p{L}\p{N}]/gu, "");
const toks = [];
lines.forEach((l, li) => l.text.split(/\s+/).filter(Boolean).forEach((w) => toks.push({ w, n: norm(w), li })));

// ---- align script tokens to transcript words (edit-distance alignment) ----
const A = toks.map((t) => t.n), B = tw.map((w) => norm(w.text));
const n = A.length, m = B.length;
const cost = (a, b) => (a === b ? 0 : a && b && (a.startsWith(b) || b.startsWith(a)) ? 0.5 : 1);
const D = Array.from({ length: n + 1 }, (_, i) => { const r = new Float64Array(m + 1); r[0] = i; return r; });
for (let j = 1; j <= m; j++) D[0][j] = j;
for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) D[i][j] = Math.min(D[i - 1][j - 1] + cost(A[i - 1], B[j - 1]), D[i - 1][j] + 1, D[i][j - 1] + 1);
const link = new Array(n).fill(-1);
let mismatches = 0;
for (let i = n, j = m; i > 0 || j > 0;) {
  if (i > 0 && j > 0) {
    const sub = cost(A[i - 1], B[j - 1]);
    if (D[i][j] === D[i - 1][j - 1] + sub) { link[i - 1] = j - 1; if (sub) mismatches++; i--; j--; continue; }
  }
  if (i > 0 && D[i][j] === D[i - 1][j] + 1) { i--; mismatches++; continue; }
  j--; mismatches++;
}
// linked tokens take the word's time; unlinked ones are interpolated between neighbours
toks.forEach((t, i) => { if (link[i] >= 0) { t.s = tw[link[i]].start; t.e = tw[link[i]].end; } });
for (let i = 0; i < toks.length; i++) {
  if (toks[i].s != null) continue;
  let a = i - 1; while (a >= 0 && toks[a].s == null) a--;
  let b = i + 1; while (b < toks.length && toks[b].s == null) b++;
  const t0 = a >= 0 ? toks[a].e : tw[0].start;
  const t1 = b < toks.length ? toks[b].s : tw[tw.length - 1].end;
  const k = b - a;
  toks[i].s = t0 + ((t1 - t0) * (i - a - 0.5)) / k;
  toks[i].e = t0 + ((t1 - t0) * (i - a + 0.4)) / k;
}

// ---- karaoke groups: ≤ MAX_WORDS words / ≤ MAX_CHARS characters, break after punctuation, never across lines ----
const groups = [];
lines.forEach((_, li) => {
  const lt = toks.filter((t) => t.li === li);
  let g = [];
  const flush = () => { if (g.length) groups.push(g); g = []; };
  lt.forEach((t) => {
    const chars = g.map((x) => x.w).join(" ").length + (g.length ? 1 : 0) + t.w.length;
    if (g.length && (g.length >= MAX_WORDS || chars > MAX_CHARS)) flush();
    g.push(t);
    if (/[,.;:?!—]$/.test(t.w) && g.length >= 2) flush();
  });
  flush();
  // no orphan last word: pull one word from the previous group of this line
  const mine = groups.filter((gr) => gr[0].li === li);
  if (mine.length >= 2) {
    const last = mine[mine.length - 1], prev = mine[mine.length - 2];
    if (last.length === 1 && prev.length >= 3 && !/[,.;:?!—]$/.test(prev[prev.length - 1].w)) last.unshift(prev.pop());
  }
});
const bodyEnd = +(toks[toks.length - 1].e + TAIL).toFixed(2);
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const out = groups.map((g, i) => {
  const t0 = g[0].s;
  const nextT0 = i + 1 < groups.length ? groups[i + 1][0].s : bodyEnd;
  const lastE = g[g.length - 1].e;
  const t1 = nextT0 - lastE > 0.6 ? lastE + 0.35 : nextT0;
  return { t0: +t0.toFixed(3), t1: +Math.min(t1, bodyEnd).toFixed(3), words: g.map((t) => ({ w: esc(t.w), s: +t.s.toFixed(3), e: +t.e.toFixed(3) })) };
});
const lineTimes = lines.map((l, li) => {
  const lt = toks.filter((t) => t.li === li);
  return { n: l.n, start: +lt[0].s.toFixed(3), end: +lt[lt.length - 1].e.toFixed(3), text: l.text };
});
fs.writeFileSync(path.join(vdir, "captions.js"),
  "// generated by make-captions.mjs: do not edit by hand, re-run it\n" +
  "window.RS_CAPTIONS = " + JSON.stringify(out) + ";\n" +
  "window.RS_LINES = " + JSON.stringify(lineTimes) + ";\n");
const words = toks.length;
const spoken = toks[toks.length - 1].e - toks[0].s;
const wpm = Math.round((words / spoken) * 60);
console.log(`captions: ${out.length} groups, ${words} words, ${spoken.toFixed(1)} s spoken (${wpm} wpm), ${mismatches} alignment edits`);
if (mismatches > Math.max(3, words * 0.08)) console.log("WARNING: the voiceover differs from script.md in many places. Check that the script is the one that was voiced, and listen for skipped or garbled lines.");

if (!flag("apply")) process.exit(0);

// ---- apply timings to index.html ----
const idxPath = path.join(vdir, "index.html");
let html = fs.readFileSync(idxPath, "utf8");
const rootEnd = (html.match(/<div\b[^>]*\bid="root"[^>]*\bdata-end-card="([\d.]+)"/) || [])[1];
const END = Number(opt("end", rootEnd || 3.5));
const total = +(bodyEnd + END).toFixed(2);
const setAttr = (tag, k, v) => (new RegExp(`\\s${k}="[^"]*"`).test(tag) ? tag.replace(new RegExp(`(\\s${k}=")[^"]*(")`), `$1${v}$2`) : tag.replace(/(\s*\/?>)$/, ` ${k}="${v}"$1`));
const lineStart = (k) => { const i = lineTimes.findIndex((l) => l.n === k); return i < 0 ? null : i === 0 ? 0 : lineTimes[i].start; };
const lineEnd = (k) => { const i = lineTimes.findIndex((l) => l.n === k); return i < 0 ? null : i + 1 < lineTimes.length ? lineTimes[i + 1].start : bodyEnd; };
const warn = [];
html = html.replace(/<section\b[^>]*\bid="s(\d+)"[^>]*>/g, (tag, nn) => {
  const r = tag.match(/data-lines="(\d+)\s*-\s*(\d+)"/);
  const a = r ? Number(r[1]) : Number(nn), b = r ? Number(r[2]) : Number(nn);
  const s = lineStart(a), e = lineEnd(b);
  if (s == null || e == null) { warn.push(`s${nn}: no script line ${a}${b !== a ? "-" + b : ""}`); return tag; }
  return setAttr(setAttr(tag, "data-start", s.toFixed(3)), "data-duration", (e - s).toFixed(3));
});
html = html.replace(/<\w+\b[^>]*\bdata-span="(all|body|end)"[^>]*>/g, (tag, span) => {
  const [s, d] = span === "all" ? [0, total] : span === "body" ? [0, bodyEnd] : [bodyEnd, END];
  return setAttr(setAttr(tag, "data-start", String(+s.toFixed(3))), "data-duration", String(+d.toFixed(3)));
});
html = html.replace(/<div\b[^>]*\bid="root"[^>]*>/, (tag) => setAttr(setAttr(tag, "data-duration", String(total)), "data-end-card", String(END)));
let voSrc = opt("vo");
if (!voSrc) voSrc = fs.existsSync(path.join(vdir, "assets", "vo.wav")) ? "assets/vo.wav" : fs.existsSync(path.join(vdir, "assets", "vo.mp3")) ? "assets/vo.mp3" : "assets/vo.wav";
if (!fs.existsSync(path.join(vdir, voSrc))) warn.push(`voiceover file ${voSrc} does not exist yet: the render will be silent`);
const vo = `<audio id="vo" src="${voSrc}" data-start="0" data-track-index="7" data-volume="1"></audio>`;
html = /<audio\b[^>]*id="vo"[^>]*><\/audio>/.test(html) ? html.replace(/<audio\b[^>]*id="vo"[^>]*><\/audio>/, vo) : html.replace("<!-- RS:VO -->", vo);
if (opt("bed")) {
  const bed = `<audio id="bed" src="${opt("bed")}" data-start="0" data-duration="${total}" data-track-index="8" data-volume="${opt("bed-volume", "0.08")}"></audio>`;
  html = /<audio\b[^>]*id="bed"[^>]*><\/audio>/.test(html) ? html.replace(/<audio\b[^>]*id="bed"[^>]*><\/audio>/, bed) : html.replace("<!-- RS:BED -->", bed);
}
fs.writeFileSync(idxPath, html);
const secCount = (html.match(/<section\b[^>]*\bid="s\d+"/g) || []).length;
console.log(`applied: ${secCount} scenes, body ends ${bodyEnd} s, end card ${END} s, total ${total} s`);
for (const l of lineTimes) console.log(`  line ${String(l.n).padStart(2)}  ${l.start.toFixed(2).padStart(6)} s  ${l.text}`);
warn.forEach((w) => console.log("WARNING: " + w));
