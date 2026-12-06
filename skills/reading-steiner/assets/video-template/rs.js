// Reading Steiner motion engine. Every video made with the skill uses it, so motion stays consistent.
// Times are global seconds on ONE root GSAP timeline (HyperFrames seeks it frame by frame).
//
// Scenes are declared in HTML (one <section> per chapter of 2–4 script lines):
//   <section id="s03" class="clip scene" data-lines="4-5" data-bg="<field>" data-tx="slab">
//     data-bg = a colour field name from the theme (theme.js → window.RS_THEME.fields)
//     data-tx = flood | slab | zoom | whip | shutter | cut   (how we get INTO this scene)
// RS.finish() wires every transition at the scene boundaries, builds captions and the end card, and registers the timeline.
//
// Anti-glitch contract (references/design-system.md §7):
//   1. A colour field only changes under full cover (the transition owns it).
//   2. Every element's hidden state is set at t = 0; later tweens use immediateRender:false.
//   3. One property of one element is driven by one tween at a time (breathe/drift go on wrappers, shake on margins).
//   4. No CSS transitions/animations, no Math.random, no requestAnimationFrame, no Date: everything is a function of timeline time.
(function () {
  const root = document.getElementById("root");
  const THEME = window.RS_THEME || { fields: {}, order: [], endField: null, tokens: {} };
  const KEYS = { bg: "--bg", fg: "--fg", sub: "--sub", acc: "--acc", accInk: "--acc-ink", alt: "--alt", shadow: "--shadow", dot: "--dot" };
  const FIELDS = {};
  for (const [name, f] of Object.entries(THEME.fields || {})) {
    FIELDS[name] = {};
    for (const [k, v] of Object.entries(KEYS)) if (f[k] != null) FIELDS[name][v] = f[k];
  }
  const FIRST = (THEME.order && THEME.order[0]) || Object.keys(FIELDS)[0];
  const tl = gsap.timeline({ paused: true });
  const bgLog = [];

  const all = (s, ctx) => {
    if (typeof s === "string") return Array.from((ctx || document).querySelectorAll(s));
    if (s instanceof Element) return [s];
    return Array.from(s || []).flatMap((x) => all(x, ctx));
  };
  const one = (s, ctx) => all(s, ctx)[0];
  const isSvg = (el) => el instanceof SVGElement;
  const pad2 = (n) => String(n).padStart(2, "0");
  const num = (v, d) => (v == null || v === "" ? d : Number(v));
  const IR = { immediateRender: false };
  const fx = () => document.getElementById("fx");
  // word key used to match spoken words: lower case, accents stripped, letters and digits of any script kept
  const key = (s) => String(s).toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^\p{L}\p{N}]/gu, "");
  const L = (n) => { const l = (window.RS_LINES || []).find((x) => x.n === n); return l ? l.start : 0; };
  const LE = (n) => { const l = (window.RS_LINES || []).find((x) => x.n === n); return l ? l.end : 0; };
  // the time the voice says `word` (first match at/after `after` seconds): lock a move to a spoken word.
  // If the word isn't found (no voice yet, or a typo) it returns `fallback` (default `after`), so a fresh project still plays.
  const W = (word, after = 0, fallback) => {
    const k = key(word);
    for (const g of window.RS_CAPTIONS || []) for (const w of g.words) if (w.s >= after - 0.01 && key(w.w) === k) return w.s;
    if ((window.RS_CAPTIONS || []).length) console.warn(`RS.W: "${word}" is not spoken after ${after.toFixed(2)} s`);
    return fallback == null ? after : fallback;
  };

  // ---------------------------------------------------------------- colour fields
  const field = (name) => FIELDS[name] || FIELDS[FIRST] || {};
  function bg(name, t) {
    tl.set(root, field(name), t);
    bgLog.push([t, name]);
    bgLog.sort((a, b) => a[0] - b[0]);
  }
  const bgAt = (t) => { let m = bgLog.length ? bgLog[0][1] : FIRST; for (const [tt, mm] of bgLog) if (tt <= t + 1e-6) m = mm; return m; };
  const col = (name, k) => field(name)[KEYS[k] || k];

  // a full-cover div in #fx, hidden at 0, shown at `show`, hidden again at `hide`
  function coverEl(css, show, hide) {
    const d = document.createElement("div");
    Object.assign(d.style, css);
    fx().appendChild(d);
    tl.set(d, { opacity: 0 }, 0);
    tl.set(d, { opacity: 1 }, show);
    tl.set(d, { opacity: 0 }, hide);
    return d;
  }

  // ---------------------------------------------------------------- header (series bar, or #NNN · tag, or nothing)
  function header() {
    const el = document.getElementById("series");
    if (!el) return;
    const s = root.dataset.series, num3 = root.dataset.num, tag = root.dataset.tag || "", label = root.dataset.seriesLabel || "Part";
    if (root.dataset.header === "off") { el.innerHTML = ""; return; }
    if (s) {
      const [k, n] = s.split("/").map(Number);
      const segs = Array.from({ length: n }, (_, i) => `<i class="${i + 1 < k ? "on" : i + 1 === k ? "now" : ""}"></i>`).join("");
      el.innerHTML = `<span class="day">${label} ${pad2(k)}<i>/${pad2(n)}</i></span><div class="bar" style="--n:${n}">${segs}</div>`;
    } else if (num3 || tag) {
      el.innerHTML = `${num3 ? `<span class="day">#${String(num3).padStart(3, "0")}</span>` : ""}${tag ? `<span class="tag">${tag}</span>` : ""}`;
    }
  }

  // ================================================================ TRANSITIONS
  // Each one covers the frame completely at the boundary time t, switches the field under that cover,
  // then reveals the next scene. The cut is never on a readable frame.
  const TX = {
    // two circles (new accent, then new background) grow from a point and swallow the frame
    flood(t, to, o = {}) {
      const [x, y] = o.at || [540, 900];
      const R = Math.hypot(Math.max(x, 1080 - x), Math.max(y, 1920 - y)) * 1.04;
      const S = (2 * R) / 100;
      const base = { left: x - 50 + "px", top: y - 50 + "px", width: "100px", height: "100px", borderRadius: "50%" };
      const a = coverEl({ ...base, background: col(to, "acc") }, t - 0.5, t);
      const b = coverEl({ ...base, background: col(to, "bg") }, t - 0.4, t);
      tl.fromTo(a, { scale: 0 }, { scale: S, duration: 0.42, ease: "power3.in", ...IR }, t - 0.5);
      tl.fromTo(b, { scale: 0 }, { scale: S, duration: 0.4, ease: "power3.in", ...IR }, t - 0.4);
      if (o.out) tl.to(o.out, { scale: 0.9, duration: 0.4, ease: "power2.in" }, t - 0.4);
      bg(to, t);
      if (o.in) punchIn(o.in, t);
    },
    // three skewed slabs (alt, accent, new background) sweep across; the last one covers
    slab(t, to, o = {}) {
      const dir = o.dir === "right" ? -1 : 1;
      [col(to, "alt"), col(to, "acc"), col(to, "bg")].forEach((c, i) => {
        const st = t - 0.44 + i * 0.07;
        const d = coverEl({ left: "-260px", top: "-100px", width: "1600px", height: "2120px", background: c, transform: "skewX(-14deg)" }, st, t);
        tl.fromTo(d, { x: 1700 * dir, skewX: -14 }, { x: 0, skewX: -14, duration: 0.3, ease: "power3.inOut", ...IR }, st);
      });
      if (o.out) tl.to(o.out, { x: -260 * dir, duration: 0.42, ease: "power3.in" }, t - 0.42);
      bg(to, t);
      if (o.in) tl.fromTo(o.in, { x: 320 * dir }, { x: 0, duration: 0.6, ease: "expo.out", ...IR }, t);
    },
    // the old scene rushes into the camera (scale + blur), the new one lands from 1.35x
    zoom(t, to, o = {}) {
      if (o.out) {
        if (o.origin) tl.set(o.out, { transformOrigin: o.origin }, t - 0.4);
        tl.fromTo(o.out, { scale: 1, filter: "blur(0px)" }, { scale: 5, filter: "blur(18px)", duration: 0.4, ease: "power4.in", ...IR }, t - 0.4);
      }
      const c = coverEl({ left: 0, top: 0, width: "1080px", height: "1920px", background: col(to, "bg") }, t - 0.14, t);
      tl.fromTo(c, { opacity: 0 }, { opacity: 1, duration: 0.14, ease: "power2.in", ...IR }, t - 0.14);
      bg(to, t);
      if (o.in) tl.fromTo(o.in, { scale: 1.35, filter: "blur(14px)" }, { scale: 1, filter: "blur(0px)", duration: 0.6, ease: "expo.out", ...IR }, t);
    },
    // whip pan: the old scene and a slab of the new colour fly sideways with motion blur
    whip(t, to, o = {}) {
      const dir = o.dir === "right" ? -1 : 1;
      if (o.out) tl.to(o.out, { x: -1250 * dir, filter: "blur(22px)", duration: 0.3, ease: "power3.in" }, t - 0.3);
      const c = coverEl({ left: 0, top: 0, width: "1080px", height: "1920px", background: col(to, "bg") }, t - 0.3, t);
      tl.fromTo(c, { x: 1150 * dir }, { x: 0, duration: 0.3, ease: "power3.in", ...IR }, t - 0.3);
      bg(to, t);
      if (o.in) tl.fromTo(o.in, { x: 700 * dir, filter: "blur(20px)" }, { x: 0, filter: "blur(0px)", duration: 0.55, ease: "expo.out", ...IR }, t);
    },
    // six vertical shutters close in, alternating new background / accent, top / bottom
    shutter(t, to, o = {}) {
      for (let i = 0; i < 6; i++) {
        const st = t - 0.38 + i * 0.03;
        const d = coverEl({ left: i * 180 - 1 + "px", top: 0, width: "182px", height: "1920px", background: i % 2 ? col(to, "acc") : col(to, "bg"),
          transformOrigin: i % 2 ? "50% 100%" : "50% 0%" }, st, t);
        tl.fromTo(d, { scaleY: 0 }, { scaleY: 1, duration: 0.23, ease: "power3.in", ...IR }, st);
      }
      // the accent strips must end covered too: a last full cover in the new background
      const c = coverEl({ left: 0, top: 0, width: "1080px", height: "1920px", background: col(to, "bg") }, t - 0.06, t);
      tl.fromTo(c, { opacity: 0 }, { opacity: 1, duration: 0.06, ease: "none", ...IR }, t - 0.06);
      bg(to, t);
      if (o.in) punchIn(o.in, t);
    },
    cut(t, to, o = {}) { bg(to, t); if (o.in) punchIn(o.in, t); },
  };
  function punchIn(sel, t) { tl.fromTo(sel, { scale: 1.12 }, { scale: 1, duration: 0.5, ease: "expo.out", ...IR }, t); }

  // ================================================================ ENTRANCES / EXITS
  // rise: y + blur + opacity, staggered (the default for labels, cards, notes)
  function rise(sel, t, o = {}) {
    const els = all(sel);
    const dur = num(o.dur, 0.5), st = num(o.stagger, 0.08), y = num(o.y, 50);
    els.forEach((el, i) => {
      const at = t + i * st;
      tl.set(el, { opacity: 0 }, 0);
      if (isSvg(el)) tl.fromTo(el, { opacity: 0 }, { opacity: 1, duration: dur * 0.6, ease: "power2.out", ...IR }, at);
      else tl.fromTo(el, { opacity: 0, y, filter: "blur(8px)" }, { opacity: 1, y: 0, filter: "blur(0px)", duration: dur, ease: "expo.out", ...IR }, at);
    });
    return t + Math.max(0, els.length - 1) * st + dur;
  }
  // pop: scale from small with overshoot and a little rotation (stickers, chips, icons). data-rot sets the resting angle.
  function pop(sel, t, o = {}) {
    const els = all(sel);
    const st = num(o.stagger, 0.09), dur = num(o.dur, 0.6);
    els.forEach((el, i) => {
      const rot0 = num(o.rot, i % 2 ? 8 : -8), rot1 = num(el.dataset.rot, num(o.endRot, 0));
      tl.set(el, { opacity: 0 }, 0);
      tl.fromTo(el, { opacity: 0, scale: 0.4, y: 40, rotation: rot0 }, { opacity: 1, scale: 1, y: 0, rotation: rot1, duration: dur, ease: "back.out(2.2)", ...IR }, t + i * st);
    });
    return t + Math.max(0, els.length - 1) * st + dur;
  }
  // slam: comes in huge and hits, then shakes the scene. Returns the hit time.
  function slam(sel, t, o = {}) {
    const els = all(sel);
    els.forEach((el, i) => {
      tl.set(el, { opacity: 0 }, 0);
      tl.fromTo(el, { opacity: 0, scale: num(o.from, 2.4) }, { opacity: 1, scale: 1, duration: 0.26, ease: "power4.in", ...IR }, t + i * num(o.stagger, 0.12));
    });
    const hit = t + 0.26 + Math.max(0, els.length - 1) * num(o.stagger, 0.12);
    if (o.shake !== false && els[0]) shake(o.shake || els[0].closest(".scene") || els[0], hit - 0.02, { amp: num(o.amp, 16) });
    return hit;
  }
  // fast exit: up, blur, fade
  function exit(sel, t, o = {}) {
    const dur = num(o.dur, 0.2);
    all(sel).forEach((el) => {
      if (isSvg(el)) tl.to(el, { opacity: 0, duration: dur, ease: "power3.in" }, t);
      else tl.to(el, { opacity: 0, y: num(o.y, -36), scale: 0.96, filter: "blur(8px)", duration: dur, ease: "power3.in" }, t);
    });
    return t + dur;
  }
  // swap one element for another on the same spot: fast exit, then pop/rise the new one
  function swap(outSel, inSel, t, how = "rise") { exit(outSel, t - 0.2, { dur: 0.18 }); return (how === "pop" ? pop : rise)(inSel, t); }

  // headline: each word slides up out of a mask (keeps .hl spans whole), then the highlighter sweeps in
  function headIn(sel, t, o = {}) {
    const el = one(sel);
    if (!el) return t;
    if (!el.dataset.split) {
      const parts = [];
      Array.from(el.childNodes).forEach((node) => {
        if (node.nodeType === 3) {
          node.textContent.split(/(\s+)/).forEach((p) => {
            if (!p) return;
            if (/^\s+$/.test(p)) parts.push(document.createTextNode(p));
            else { const m = document.createElement("span"); m.className = "wm"; const w = document.createElement("span"); w.className = "wi"; w.textContent = p; m.appendChild(w); parts.push(m); }
          });
        } else if (node.nodeType === 1 && node.tagName === "BR") parts.push(node);
        else { const m = document.createElement("span"); m.className = "wm"; const w = document.createElement("span"); w.className = "wi"; w.appendChild(node); m.appendChild(w); parts.push(m); }
      });
      el.textContent = "";
      parts.forEach((p) => el.appendChild(p));
      el.dataset.split = "1";
    }
    const wis = all(".wi", el);
    const st = num(o.stagger, 0.07);
    tl.set(el, { opacity: 0 }, 0); // hidden as a block too, so a swapped headline never overlaps the old one
    tl.set(el, { opacity: 1 }, t);
    wis.forEach((w, i) => {
      tl.set(w, { yPercent: 115 }, 0);
      tl.fromTo(w, { yPercent: 115 }, { yPercent: 0, duration: num(o.dur, 0.55), ease: "power4.out", ...IR }, t + i * st);
    });
    const done = t + (wis.length - 1) * st + 0.4;
    if (all(".hlbg", el).length) highlight(all(".hl", el), done);
    return done + 0.3;
  }
  // .hl > .hlbg (the block, z 0) + .hlt (the text, z 1). Static headlines (the hook) show it from frame 0.
  function ensureHl() {
    all(".hl").forEach((h) => {
      if (one(".hlbg", h)) return;
      const tx = document.createElement("span"); tx.className = "hlt";
      while (h.firstChild) tx.appendChild(h.firstChild);
      const b = document.createElement("span"); b.className = "hlbg";
      h.appendChild(b); h.appendChild(tx);
    });
  }
  function highlight(sel, t) {
    all(sel).forEach((h) => { const b = one(".hlbg", h); if (!b) return; tl.set(b, { scaleX: 0 }, 0); tl.fromTo(b, { scaleX: 0 }, { scaleX: 1, duration: 0.32, ease: "power3.out", ...IR }, t); });
    return t + 0.32;
  }
  // per-word rise for body text
  function words(sel, t, o = {}) {
    const el = one(sel);
    if (!el) return t;
    const parts = [];
    Array.from(el.childNodes).forEach((node) => {
      if (node.nodeType === 3) node.textContent.split(/(\s+)/).forEach((p) => {
        if (!p) return;
        if (/^\s+$/.test(p)) parts.push(document.createTextNode(p));
        else { const s = document.createElement("span"); s.className = "wd"; s.style.display = "inline-block"; s.textContent = p; parts.push(s); }
      });
      else { if (node.nodeType === 1 && node.tagName !== "BR") { node.classList.add("wd"); node.style.display = "inline-block"; } parts.push(node); }
    });
    el.textContent = "";
    parts.forEach((p) => el.appendChild(p));
    return rise(all(".wd", el), t, { stagger: num(o.stagger, 0.06), dur: num(o.dur, 0.4), y: num(o.y, 24) });
  }
  // grow: bars grow from their left edge (score bars, progress, charts)
  function grow(sel, t, o = {}) {
    const els = all(sel), st = num(o.stagger, 0.1), dur = num(o.dur, 0.6);
    els.forEach((el, i) => {
      tl.set(el, { opacity: 0, scaleX: 0 }, 0);
      tl.fromTo(el, { opacity: 1, scaleX: 0 }, { opacity: 1, scaleX: 1, duration: dur, ease: "expo.out", ...IR }, t + i * st);
    });
    return t + Math.max(0, els.length - 1) * st + dur;
  }
  // press: a keycap / button gets pushed down and springs back (the accent flashes on the face)
  function press(sel, t, o = {}) {
    const el = one(sel);
    if (!el) return t;
    const depth = num(o.depth, 18), base = num(o.base, 22);
    tl.to(el, { keyframes: [
      { y: depth, boxShadow: `0 ${base - depth}px 0 var(--line)`, backgroundColor: col(bgAt(t), "acc"), duration: 0.08, ease: "power2.in" },
      { y: 0, boxShadow: `0 ${base}px 0 var(--line)`, backgroundColor: "var(--card)", duration: 0.35, ease: "back.out(3)" } ] }, t);
    return t + 0.43;
  }

  // ================================================================ DIAGRAM MOVES
  function drawOn(sel, t, dur = 0.5, ease = "power2.inOut") {
    all(sel).forEach((el) => {
      el.setAttribute("pathLength", "1");
      el.setAttribute("stroke-dasharray", "1 1");
      el.setAttribute("stroke-dashoffset", "1");
      tl.set(el, { opacity: 0 }, 0); // round caps paint a dot at zero length: hide until drawing starts
      tl.set(el, { opacity: 1 }, t);
      tl.fromTo(el, { attr: { "stroke-dashoffset": 1 } }, { attr: { "stroke-dashoffset": 0 }, duration: dur, ease, ...IR }, t);
    });
    return t + dur;
  }
  function typeOn(sel, t, o = {}) {
    const el = one(sel);
    if (!el) return t;
    const step = num(o.step, 0.045);
    const text = el.textContent;
    el.classList.add("typed");
    el.innerHTML = Array.from(text).map((ch) => `<span class="ch">${ch === "<" ? "&lt;" : ch === "&" ? "&amp;" : ch}</span>`).join("") + `<span class="cur"></span>`;
    const chars = all(".ch", el), cur = one(".cur", el);
    tl.set(chars, { opacity: 0 }, 0);
    tl.set(cur, { opacity: 0, left: "0em" }, 0);
    tl.set(cur, { opacity: 1 }, t - 0.01);
    chars.forEach((c, i) => { tl.set(c, { opacity: 1 }, t + i * step); tl.set(cur, { left: (i + 1) * 0.6 + "em" }, t + i * step); });
    const done = t + chars.length * step;
    if (!o.keepCursor) { tl.set(cur, { opacity: 0 }, done + 0.25); tl.set(cur, { opacity: 1 }, done + 0.5); tl.set(cur, { opacity: 0 }, done + 0.75); }
    return done;
  }
  function count(sel, from, to, t, dur = 0.8, decimals = 0, suffix = "") {
    const el = one(sel), o = { v: from };
    if (!el) return t;
    const lang = document.documentElement.lang || "en";
    const f = (v) => Number(v).toLocaleString(lang, { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) + suffix;
    el.textContent = f(from);
    tl.to(o, { v: to, duration: dur, ease: "power2.out", onUpdate: () => (el.textContent = f(o.v)) }, t);
    return t + dur;
  }
  // a dot travels along an SVG path
  function pulse(pathSel, dotSel, t, dur = 0.4, o = {}) {
    const path = one(pathSel), dot = one(dotSel), Ln = path.getTotalLength(), N = 24;
    const pts = Array.from({ length: N + 1 }, (_, i) => path.getPointAtLength((Ln * i) / N));
    tl.set(dot, { opacity: 0 }, 0);
    tl.set(dot, { attr: { cx: pts[0].x, cy: pts[0].y }, opacity: 1 }, t);
    tl.to(dot, { keyframes: pts.slice(1).map((p) => ({ attr: { cx: p.x, cy: p.y }, duration: dur / N, ease: "none" })) }, t);
    if (o.hide) tl.set(dot, { opacity: 0 }, t + dur + 0.05);
    return t + dur;
  }
  // diagram nodes (.node circles) fill with the accent, or empty again
  function light(sel, t) { tl.to(all(sel), { fillOpacity: 1, stroke: col(bgAt(t), "acc"), duration: 0.12, ease: "power2.out" }, t); return t + 0.12; }
  function dim(sel, t) { tl.to(all(sel), { fillOpacity: 0, stroke: col(bgAt(t), "fg"), duration: 0.15 }, t); return t + 0.15; }

  // ================================================================ CAMERA / LIFE
  // decaying shake A·sin(2πft)·e^(−dt), on margins so it never fights a transform tween or moves a positioned box
  function shake(sel, t, o = {}) {
    const el = one(sel); if (!el) return t;
    const A = num(o.amp, 16), f = num(o.freq, 11), dk = num(o.decay, 7), dur = num(o.dur, 0.45), step = 1 / 60;
    const frames = [];
    for (let s = step; s <= dur + 1e-6; s += step) {
      const e = Math.exp(-dk * s);
      frames.push({ marginLeft: (A * Math.sin(2 * Math.PI * f * s) * e).toFixed(2) + "px", marginTop: (0.6 * A * Math.sin(2 * Math.PI * f * s * 0.9) * e).toFixed(2) + "px", duration: step, ease: "none" });
    }
    frames.push({ marginLeft: "0px", marginTop: "0px", duration: step, ease: "none" });
    tl.to(el, { keyframes: frames }, t);
    return t + dur;
  }
  // idle float on a .float wrapper: anything on screen for more than ~2 s should breathe
  function breathe(sel, t0, t1, o = {}) {
    const half = num(o.period, 2.6) / 2, n = Math.max(0, Math.floor((t1 - t0) / half) - 1);
    all(sel).forEach((el, i) => tl.fromTo(el, { y: 0 }, { y: -num(o.amp, 12), duration: half, ease: "sine.inOut", repeat: n, yoyo: true, ...IR }, t0 + i * 0.3));
  }
  // slow sideways drift (echo words)
  function drift(sel, t0, t1, dx = -140) { all(sel).forEach((el) => tl.fromTo(el, { x: 0 }, { x: dx, duration: Math.max(0.5, t1 - t0), ease: "sine.inOut", ...IR }, t0)); }

  // ================================================================ CAPTIONS (karaoke groups from captions.js)
  function captions() {
    const box = document.getElementById("captions");
    const groups = window.RS_CAPTIONS || [];
    if (!box || !groups.length) return;
    groups.forEach((g) => {
      const div = document.createElement("div");
      div.className = "cg";
      div.innerHTML = g.words.map((w) => `<span class="w">${w.w}</span>`).join(" ");
      box.appendChild(div);
      tl.set(div, { opacity: 1 }, g.t0);
      tl.fromTo(div, { y: 22, scale: 0.92 }, { y: 0, scale: 1, duration: 0.16, ease: "back.out(2)", ...IR }, g.t0);
      tl.set(div, { opacity: 0 }, g.t1);
      all(".w", div).forEach((sp, i) => {
        const w = g.words[i];
        const until = i + 1 < g.words.length ? g.words[i + 1].s : g.t1;
        tl.set(sp, { attr: { class: "w on" } }, w.s);
        tl.fromTo(sp, { scale: 1.16 }, { scale: 1, duration: 0.18, ease: "power2.out", ...IR }, w.s);
        tl.set(sp, { attr: { class: "w" } }, until);
      });
    });
  }

  // ================================================================ END CARD
  // Either your own sting video (<video id="end">) or the built-in card (<div id="end"> with .brand / .handle / #next).
  function endCard() {
    const end = document.getElementById("end");
    if (!end) return;
    const t = Number(end.dataset.start || 0);
    if (end.tagName !== "VIDEO") {
      pop(all(".brand", end), t + 0.25, { rot: -6 });
      rise(all(".handle", end), t + 0.6, { y: 24 });
      all(".brand", end).forEach((b) => tl.fromTo(b, { y: 0 }, { y: -10, duration: 1.4, ease: "sine.inOut", repeat: 1, yoyo: true, ...IR }, t + 0.9));
    }
    const next = document.getElementById("next");
    if (next && next.textContent.trim()) rise(next, t + (end.tagName === "VIDEO" ? 2.45 : 1.0), { dur: 0.45, y: 18 });
  }

  // ================================================================ SCENES + FINISH
  function scenes() {
    const secs = all("section.scene").sort((a, b) => Number(a.dataset.start) - Number(b.dataset.start));
    secs.forEach((s, i) => {
      const t = Number(s.dataset.start), to = s.dataset.bg || FIRST;
      if (i === 0) { bg(to, 0); return; }
      const prev = secs[i - 1];
      const kind = s.dataset.tx || (to === (prev.dataset.bg || FIRST) ? "cut" : "flood");
      const o = { out: prev, in: s, at: s.dataset.txAt ? s.dataset.txAt.split(",").map(Number) : undefined, origin: s.dataset.txOrigin, dir: s.dataset.txDir };
      (TX[kind] || TX.cut)(t, to, o);
    });
    // into the end card: a shutter (or root data-end-tx) to the theme's end field
    const end = document.getElementById("end");
    if (end && secs.length) TX[root.dataset.endTx || "shutter"](Number(end.dataset.start), root.dataset.endBg || THEME.endField || FIRST, { out: secs[secs.length - 1] });
    all(".echo").forEach((e) => { e.setAttribute("aria-hidden", "true"); e.setAttribute("data-layout-ignore", ""); });
  }
  function finish() {
    scenes();
    captions();
    endCard();
    tl.set({}, {}, Number(root.dataset.duration) - 0.01);
    window.__timelines = window.__timelines || {};
    window.__timelines["main"] = tl;
    tl.seek(0);
  }

  header();
  ensureHl();
  window.RS = { THEME, FIELDS, tl, L, LE, W, key, bg, bgAt, col, TX, rise, arrive: rise, pop, slam, exit, swap, headIn, highlight, words, grow, press,
    drawOn, typeOn, count, pulse, light, dim, shake, breathe, drift, captions, endCard, scenes, finish, all, one };
})();
