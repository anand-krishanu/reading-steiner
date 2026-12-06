// Theme loading and compiling, shared by new-video.mjs and set-theme.mjs.
// A theme is a JSON file (see references/themes.md). Compiling it writes theme.css (fonts + tokens)
// and theme.js (colour fields for rs.js) into a project folder, and copies the font files it needs.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const SKILL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const BUILTIN = path.join(SKILL, "assets", "themes");
const SKILL_FONTS = path.join(SKILL, "assets", "fonts");
const ROLES = { display: ["RS Display", "sans-serif"], sans: ["RS Sans", "sans-serif"], hand: ["RS Hand", "cursive"], mono: ["RS Mono", "monospace"] };
const FIELD_KEYS = ["bg", "fg", "sub", "acc", "accInk", "alt", "shadow", "dot"];

export function listThemes(workspace) {
  const names = new Set();
  for (const dir of [BUILTIN, workspace && path.join(workspace, "themes")]) {
    if (dir && fs.existsSync(dir)) for (const f of fs.readdirSync(dir)) if (f.endsWith(".json")) names.add(f.replace(/\.json$/, ""));
  }
  return [...names].sort();
}

// name ("bold-blocks"), a workspace theme (<workspace>/themes/<name>.json) or a path to a JSON file
export function loadTheme(ref, workspace) {
  const candidates = [];
  if (ref && (ref.endsWith(".json") || ref.includes("/") || ref.includes("\\"))) candidates.push(path.resolve(workspace || ".", ref));
  if (workspace) candidates.push(path.join(workspace, "themes", `${ref}.json`));
  candidates.push(path.join(BUILTIN, `${ref}.json`));
  const file = candidates.find((p) => fs.existsSync(p));
  if (!file) throw new Error(`theme "${ref}" not found. Built-in themes: ${listThemes(workspace).join(", ")}`);
  const theme = JSON.parse(fs.readFileSync(file, "utf8"));
  validate(theme, file);
  theme.__file = file;
  return theme;
}

export function validate(t, file = "theme") {
  const err = (m) => { throw new Error(`${file}: ${m}`); };
  if (!t.name) err("missing name");
  for (const r of Object.keys(ROLES)) if (!t.fonts?.[r]?.files || !Object.keys(t.fonts[r].files).length) err(`fonts.${r}.files is missing`);
  const fields = Object.keys(t.fields || {});
  if (fields.length < 3) err("needs at least 3 colour fields");
  for (const [n, f] of Object.entries(t.fields)) {
    if (!/^[a-z][a-z0-9-]*$/.test(n)) err(`field name "${n}" must be lower-case letters, digits or hyphens`);
    for (const k of FIELD_KEYS) if (!f[k]) err(`fields.${n}.${k} is missing`);
  }
  const order = t.order || fields;
  for (const n of order) if (!t.fields[n]) err(`order lists "${n}", which is not a field`);
  if (t.endField && !t.fields[t.endField]) err(`endField "${t.endField}" is not a field`);
  return true;
}

function fontFile(theme, file) {
  const dirs = [SKILL_FONTS, path.dirname(theme.__file), path.join(path.dirname(theme.__file), "fonts")];
  const p = dirs.map((d) => path.join(d, file)).find((x) => fs.existsSync(x));
  if (!p) throw new Error(`font file ${file} (theme ${theme.name}) not found in ${dirs.join(", ")}`);
  return p;
}

const tok = (t, k, d) => (t.tokens && t.tokens[k] != null ? t.tokens[k] : d);

export function themeCss(theme, fieldName) {
  const faces = [];
  for (const [role, [fam, fallback]] of Object.entries(ROLES)) {
    for (const [weight, file] of Object.entries(theme.fonts[role].files)) {
      faces.push(`@font-face { font-family: "${fam}"; src: url("assets/fonts/${file}") format("woff2"); font-weight: ${weight}; font-style: normal; }`);
    }
  }
  const f = theme.fields[fieldName] || theme.fields[(theme.order || Object.keys(theme.fields))[0]];
  const vars = {
    "--display": `"RS Display", ${ROLES.display[1]}`, "--sans": `"RS Sans", ${ROLES.sans[1]}`, "--hand": `"RS Hand", ${ROLES.hand[1]}`, "--mono": `"RS Mono", ${ROLES.mono[1]}`,
    "--card": tok(theme, "card", "#ffffff"), "--card-text": tok(theme, "cardText", "#111111"), "--line": tok(theme, "line", "#111111"),
    "--radius": `${tok(theme, "radius", 24)}px`, "--border": `${tok(theme, "border", 6)}px`,
    "--display-weight": tok(theme, "displayWeight", 400), "--display-case": tok(theme, "displayCase", "uppercase"), "--display-scale": tok(theme, "displayScale", 1),
    "--grain": tok(theme, "grain", 0.14), "--vignette": tok(theme, "vignette", 0.2),
  };
  const fieldVars = { "--bg": f.bg, "--fg": f.fg, "--sub": f.sub, "--acc": f.acc, "--acc-ink": f.accInk, "--alt": f.alt, "--shadow": f.shadow, "--dot": f.dot };
  const block = (o) => Object.entries(o).map(([k, v]) => `  ${k}: ${v};`).join("\n");
  return `/* generated from theme "${theme.name}" by reading-steiner: re-run set-theme.mjs instead of editing */\n${faces.join("\n")}\n\n:root {\n${block(vars)}\n}\n#root {\n${block(fieldVars)}\n}\n`;
}

export function themeJs(theme) {
  const { name, label, fields, tokens } = theme;
  const order = theme.order || Object.keys(fields);
  return `// generated from theme "${name}" by reading-steiner: re-run set-theme.mjs instead of editing\nwindow.RS_THEME = ${JSON.stringify({ name, label, order, endField: theme.endField || order[0], tokens, fields }, null, 2)};\n`;
}

// write theme.css + theme.js and copy fonts into a project folder (video/ or cover/)
export function applyTheme(theme, projectDir, fieldName) {
  fs.writeFileSync(path.join(projectDir, "theme.css"), themeCss(theme, fieldName));
  fs.writeFileSync(path.join(projectDir, "theme.js"), themeJs(theme));
  const fd = path.join(projectDir, "assets", "fonts");
  fs.mkdirSync(fd, { recursive: true });
  for (const role of Object.keys(ROLES)) for (const file of Object.values(theme.fonts[role].files)) fs.copyFileSync(fontFile(theme, file), path.join(fd, file));
}
