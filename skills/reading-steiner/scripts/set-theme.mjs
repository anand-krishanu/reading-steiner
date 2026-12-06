#!/usr/bin/env node
// Switch an existing video project to another theme (or re-apply a theme you edited).
//
//   node <skill>/scripts/set-theme.mjs --video videos/004-why-the-sky-is-blue --theme chalkboard [--cover-bg <field>]
//   node <skill>/scripts/set-theme.mjs --list
//
// Rewrites video/theme.css, video/theme.js, cover/theme.css, cover/theme.js and copies the fonts.
// Field names differ between themes, so it also maps every data-bg in video/index.html and cover/index.html
// to the new theme by position in the theme's `order` (1st field → 1st field, …). Check the storyboard afterwards.
import fs from "node:fs";
import path from "node:path";
import { loadTheme, applyTheme, listThemes } from "./lib/theme.mjs";

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf("--" + k); return i >= 0 && args[i + 1] != null && !args[i + 1].startsWith("--") ? args[i + 1] : d; };
const WS = path.resolve(opt("root", process.cwd()));
if (args.includes("--list")) { console.log(listThemes(WS).join("\n")); process.exit(0); }
const vdir = opt("video");
const ref = opt("theme");
if (!vdir || !ref) { console.error("usage: set-theme.mjs --video <dir> --theme <name|path> [--cover-bg <field>]   |   --list"); process.exit(2); }
const dir = path.resolve(WS, vdir);
const theme = loadTheme(ref, WS);
const order = theme.order || Object.keys(theme.fields);

let oldOrder = [];
const oldJs = path.join(dir, "video", "theme.js");
if (fs.existsSync(oldJs)) {
  const m = fs.readFileSync(oldJs, "utf8").match(/"order":\s*(\[[^\]]*\])/);
  if (m) oldOrder = JSON.parse(m[1]);
}
const mapField = (name) => { const i = oldOrder.indexOf(name); return i >= 0 ? order[i % order.length] : theme.fields[name] ? name : order[0]; };
let coverBg = opt("cover-bg");
for (const p of ["video", "cover"]) {
  const html = path.join(dir, p, "index.html");
  if (!fs.existsSync(html)) continue;
  let s = fs.readFileSync(html, "utf8");
  s = s.replace(/data-bg="([^"]*)"/g, (_, n) => { const m = p === "cover" && coverBg ? coverBg : mapField(n); if (p === "cover") coverBg = m; return `data-bg="${m}"`; });
  s = s.replace(/data-end-bg="([^"]*)"/g, (_, n) => `data-end-bg="${mapField(n)}"`);
  fs.writeFileSync(html, s);
  applyTheme(theme, path.join(dir, p), p === "cover" ? coverBg || order[0] : order[0]);
}
console.log(`${path.relative(WS, dir)} now uses theme ${theme.name} (fields: ${order.join(", ")})`);
