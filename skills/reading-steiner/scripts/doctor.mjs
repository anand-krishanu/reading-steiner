#!/usr/bin/env node
// Check that this machine can make a video: Node, ffmpeg, the HyperFrames CLI, and (optional) the local voice and transcription.
//
//   node <skill>/scripts/doctor.mjs [--hf "npx -y hyperframes@0.10"]
//
// Prints one line per check and what to do about anything missing. Exits 1 if a required piece is missing.
import { spawnSync } from "node:child_process";

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf("--" + k); return i >= 0 && args[i + 1] ? args[i + 1] : d; };
const HF = opt("hf", process.env.RS_HF || "npx -y hyperframes@0.10");
const win = process.platform === "win32";
const run = (cmd, a = [], o = {}) => spawnSync(cmd, a, { encoding: "utf8", shell: win || o.shell, timeout: o.timeout || 120000 });
let bad = 0;
const ok = (label, detail) => console.log(`  ok    ${label}${detail ? "  " + detail : ""}`);
const miss = (label, fix, required = true) => { if (required) bad++; console.log(`  ${required ? "MISS " : "skip "} ${label}\n        → ${fix}`); };

console.log("reading-steiner doctor\n");

const major = Number(process.versions.node.split(".")[0]);
major >= 18 ? ok("node", process.versions.node) : miss("node ≥ 18", "install Node.js 18 or newer from https://nodejs.org");

for (const tool of ["ffmpeg", "ffprobe"]) {
  const r = run(tool, ["-version"]);
  r.status === 0 ? ok(tool, (r.stdout.split("\n")[0] || "").replace(/ Copyright.*/, "")) : miss(tool, "install ffmpeg (https://ffmpeg.org/download.html) and put it on PATH");
}

const hf = run(`${HF} --version`, [], { shell: true, timeout: 240000 });
const ver = (hf.stdout || "").trim().split("\n").pop();
hf.status === 0 && ver ? ok("hyperframes", `${ver}  (via: ${HF})`) : miss("hyperframes CLI", `\`${HF} --version\` failed. Check npm/npx works; the CLI is Apache-2.0 and installs on first use. ${(hf.stderr || "").trim().split("\n").pop() || ""}`);

// optional: local voice (Kokoro via hyperframes tts) needs Python with kokoro-onnx
const py = process.env.HYPERFRAMES_PYTHON || (win ? "python" : "python3");
const k = run(py, ["-c", "import kokoro_onnx, soundfile; print('ok')"]);
k.status === 0 ? ok("local voice (Kokoro)", `python: ${py}`)
  : miss("local voice (Kokoro), optional", `python -m venv .venv-tts && .venv-tts/${win ? "Scripts" : "bin"}/python -m pip install kokoro-onnx soundfile, then set HYPERFRAMES_PYTHON to that python. Or use another voice (references/build.md §1).`, false);

console.log(bad ? `\n${bad} required piece(s) missing. Fix them, then run doctor again.` : "\nAll set. El Psy Kongroo.");
process.exit(bad ? 1 : 0);
