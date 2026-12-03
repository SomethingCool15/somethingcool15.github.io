// GT-OS — a terminal "operating system" rendered into a 2D canvas.
// The canvas becomes the texture on the CRT in three.js.
import { RESUME } from "./data.js";

export const C = {
  bg: "#040705", fg: "#7CFF9B", dim: "#2E8F55", hi: "#E8FFF0",
  amber: "#FFB000", red: "#FF4D6D", cyan: "#6FE3FF", osd: "#F2F6FF",
};
const FONT = '"VT323", monospace';

const MENU = [
  { cmd: "whoami", label: "WHOAMI.EXE", desc: "who is behind the signal" },
  { cmd: "career", label: "CAREER.LOG", desc: "5 teams · 2021 → now" },
  { cmd: "projects", label: "PROJECTS.DIR", desc: "things built after hours" },
  { cmd: "skills", label: "SKILLS.DAT", desc: "inventory" },
  { cmd: "test", label: "RUN_TESTS.BAT", desc: "real tests vs. this monitor" },
  { cmd: "contact", label: "CONTACT.TXT", desc: "open a channel" },
];

const wrap = (s, n) => {
  const out = []; let line = "";
  for (const w of s.split(" ")) {
    if ((line + " " + w).trim().length > n) { out.push(line); line = w; } else line = (line + " " + w).trim();
  }
  if (line) out.push(line);
  return out;
};
const fmt = (ym) => (ym ? ym.replace("-", ".") : "NOW");

export class GTOS {
  constructor(env) {
    this.env = env; // { runTests(onRow) , now() }
    this.W = 1280; this.H = 960;
    this.canvas = Object.assign(document.createElement("canvas"), { width: this.W, height: this.H });
    this.ctx = this.canvas.getContext("2d");
    this.size = 34; this.lh = 38; this.mx = 92; this.my = 84;
    this.scene = "boot"; this.t0 = performance.now();
    this.bootLines = []; this.sel = 0; this.input = ""; this.scroll = 0;
    this.hits = []; this.hover = -1;
    this.osd = { text: "▶ PLAY", until: performance.now() + 3500, ch: "CH 03" };
    this.log = []; this.running = false; this.summary = null;
    this.channel = 0; // static burst amount, read by main
    this.dirty = true;
    this.startBoot();
  }

  measure() {
    this.ctx.font = `${this.size}px ${FONT}`;
    this.cw = this.ctx.measureText("M").width;
    this.cols = Math.floor((this.W - this.mx * 2) / this.cw);
    this.rows = Math.floor((this.H - this.my * 2) / this.lh);
  }

  // ---------------- boot ----------------
  startBoot() {
    const script = [
      [0, [["GT-BIOS (C) 1986-2026  TOMAZELLI SYSTEMS", C.hi]]],
      [250, [["CPU: CURIOSITY-II @ 4.77MHz", C.dim]]],
      [180, [["MEMORY TEST: ", C.dim], ["640K OK", C.fg]]],
      [380, [["DETECTING DRIVES....... ", C.dim], ["C: CAREER  D: PROJECTS", C.fg]]],
      [300, [["LOADING CYPRESS.SYS ........ ", C.dim], ["OK", C.fg]]],
      [140, [["LOADING SELENIUM.SYS ....... ", C.dim], ["OK", C.fg]]],
      [140, [["LOADING KOTLIN.DRV ......... ", C.dim], ["OK", C.fg]]],
      [140, [["LOADING CI_PIPELINE.VXD .... ", C.dim], ["OK", C.fg]]],
      [260, [["CHECKING SIGNAL INTEGRITY... ", C.dim], ["LOCKED", C.amber]]],
      [420, [["", C.fg]]],
      [80, [["STARTING GT-OS 4.0", C.hi]]],
    ];
    let acc = 0;
    for (const [d, line] of script) { acc += d * this.env.motion(); setTimeout(() => { this.bootLines.push(line); this.dirty = true; }, acc); }
    setTimeout(() => this.go("menu", false), acc + 900 * this.env.motion());
  }

  // --------------- navigation ---------------
  go(scene, burst = true) {
    const swap = () => {
      this.scene = scene; this.scroll = 0; this.input = ""; this.hover = -1;
      const idx = ["menu", ...MENU.map((m) => m.cmd)].indexOf(scene);
      this.osd = { text: "▶ PLAY", until: performance.now() + 2200, ch: `CH ${String(3 + Math.max(0, idx)).padStart(2, "0")}` };
      if (scene === "test") this.runTests();
      this.dirty = true;
    };
    if (burst && this.env.motion()) { this.channel = 1; setTimeout(swap, 170); } else swap();
  }

  exec(raw) {
    const c = raw.trim().toLowerCase();
    if (!c) return this.go(MENU[this.sel].cmd);
    if (c === "help" || c === "ls" || c === "dir") return this.go("menu");
    const hit = MENU.find((m) => m.cmd === c || m.label.toLowerCase().startsWith(c) || m.cmd.startsWith(c));
    if (hit) return this.go(hit.cmd);
    if (c === "degauss") return this.env.degauss();
    this.error = `'${raw}' is not recognised. Try: ${MENU.map((m) => m.cmd).join(" ")}`;
    this.input = ""; this.dirty = true;
  }

  key(e) {
    if (this.scene === "boot") return;
    const k = e.key;
    if (this.scene === "menu") {
      if (k === "ArrowDown") this.sel = (this.sel + 1) % MENU.length;
      else if (k === "ArrowUp") this.sel = (this.sel + MENU.length - 1) % MENU.length;
      else if (k === "Enter") this.exec(this.input);
      else if (k === "Backspace") this.input = this.input.slice(0, -1);
      else if (/^[1-6]$/.test(k) && !this.input) this.go(MENU[+k - 1].cmd);
      else if (k.length === 1 && this.input.length < 28) { this.input += k; this.error = null; }
      else return;
    } else {
      if (k === "Escape" || k === "Backspace" || k === "q") this.go("menu");
      else if (k === "ArrowDown") this.scroll++;
      else if (k === "ArrowUp") this.scroll = Math.max(0, this.scroll - 1);
      else if (this.scene === "test" && (k === "r" || k === "Enter")) this.runTests();
      else return;
    }
    e.preventDefault(); this.dirty = true;
  }

  // uv in [0,1] (already curvature-corrected), y down
  pointer(u, v, click) {
    const x = u * this.W, y = v * this.H;
    const i = this.hits.findIndex((h) => x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h);
    if (i !== this.hover) { this.hover = i; this.dirty = true; }
    if (click && i >= 0) this.hits[i].fn();
    return i >= 0;
  }
  wheel(d) { if (this.scene !== "menu") { this.scroll = Math.max(0, this.scroll + Math.sign(d)); this.dirty = true; } }

  // --------------- tests ---------------
  async runTests() {
    if (this.running) return;
    this.running = true; this.log = []; this.summary = null; this.scroll = 0; this.dirty = true;
    this.summary = await this.env.runTests((row) => { this.log.push(row); this.dirty = true; });
    this.running = false; this.dirty = true;
  }

  // --------------- drawing ---------------
  text(s, x, y, col = C.fg, size = this.size, glow = 0) {
    const c = this.ctx;
    c.font = `${size}px ${FONT}`; c.fillStyle = col;
    if (glow) { c.shadowColor = col; c.shadowBlur = glow; }
    c.fillText(s, x, y);
    c.shadowBlur = 0;
    return c.measureText(s).width;
  }
  segs(line, x, y) { for (const [s, col] of line) x += this.text(s, x, y, col); return x; }
  bar(y, label, right) {
    const c = this.ctx;
    c.fillStyle = C.fg; c.fillRect(this.mx - 10, y - this.lh + 10, this.W - this.mx * 2 + 20, this.lh);
    this.text(" " + label, this.mx, y, C.bg);
    const w = this.ctx.measureText(right).width;
    this.text(right, this.W - this.mx - w, y, C.bg);
  }
  button(x, y, w, label, fn, col = C.fg) {
    const idx = this.hits.length;
    this.hits.push({ x: x - 8, y: y - this.lh + 8, w: w + 16, h: this.lh, fn });
    if (this.hover === idx) {
      this.ctx.fillStyle = col; this.ctx.fillRect(x - 8, y - this.lh + 10, w + 16, this.lh);
      this.text(label, x, y, C.bg);
    } else this.text(label, x, y, col);
  }

  draw(now) {
    if (!this.cw) this.measure();
    const c = this.ctx;
    c.fillStyle = C.bg; c.fillRect(0, 0, this.W, this.H);
    this.hits = [];
    this.lines = []; // plain text mirror
    const { mx, my, lh } = this;

    if (this.scene === "boot") {
      this.bootLines.forEach((l, i) => { this.segs(l, mx, my + lh * (i + 1)); this.lines.push(l.map((s) => s[0]).join("")); });
      if (Math.floor(now / 400) % 2) this.text("█", mx, my + lh * (this.bootLines.length + 1), C.fg);
    } else if (this.scene === "menu") this.drawMenu(now);
    else if (this.scene === "test") this.drawTests(now);
    else this.drawPage(now);

    // VHS on-screen display
    if (now < this.osd.until) {
      const blink = this.osd.text.startsWith("▶") ? 1 : Math.floor(now / 500) % 2;
      c.save(); c.shadowColor = "#000"; c.shadowOffsetX = 3; c.shadowOffsetY = 3;
      if (blink) this.text(this.osd.text, mx + 6, my - 18, C.osd, 46);
      const w = (this.ctx.font = `46px ${FONT}`, this.ctx.measureText(this.osd.ch).width);
      this.text(this.osd.ch, this.W - mx - w - 6, my - 18, C.osd, 46);
      c.restore();
    }
    const secs = Math.floor((now - this.t0) / 1000);
    const tc = `SP ${String(Math.floor(secs / 3600)).padStart(1, "0")}:${String(Math.floor(secs / 60) % 60).padStart(2, "0")}:${String(secs % 60).padStart(2, "0")}`;
    c.save(); c.shadowColor = "#000"; c.shadowOffsetX = 2; c.shadowOffsetY = 2;
    this.text(tc, this.W - mx - 150, this.H - my + 40, "rgba(242,246,255,.55)", 32);
    c.restore();
    this.dirty = false;
  }

  drawMenu(now) {
    const { mx, my, lh } = this;
    let y = my + 92;
    this.text(RESUME.name, mx, y, C.hi, 92, 18);
    this.lines.push(RESUME.name);
    y += 52; this.text(RESUME.title + " · " + RESUME.location, mx + 4, y, C.dim);
    this.lines.push(RESUME.title + " · " + RESUME.location);
    y += 26; this.text("─".repeat(this.cols), mx, y, C.dim);
    y += lh + 12;
    MENU.forEach((m, i) => {
      const sel = i === this.sel, hov = this.hover === this.hits.length;
      const label = `${i + 1}  ${m.label.padEnd(15)}`;
      const lineW = this.W - mx * 2;
      this.hits.push({ x: mx - 10, y: y - lh + 8, w: lineW + 20, h: lh, fn: () => { this.sel = i; this.go(m.cmd); } });
      if (sel || hov) { this.ctx.fillStyle = sel ? C.fg : C.dim; this.ctx.fillRect(mx - 10, y - lh + 10, lineW + 20, lh); }
      const fg = sel || hov ? C.bg : C.fg;
      const w = this.text((sel ? "▶ " : "  ") + label, mx, y, fg);
      this.text(m.desc, mx + w + 12, y, sel || hov ? C.bg : C.dim);
      this.lines.push(`${i + 1} ${m.label} — ${m.desc}`);
      y += lh + 8;
    });
    y += 22;
    const prompt = "C:\\GT> ";
    const pw = this.text(prompt, mx, y, C.amber);
    const iw = this.text(this.input, mx + pw, y, C.hi);
    if (Math.floor(now / 450) % 2) this.text("█", mx + pw + iw, y, C.fg);
    y += lh;
    if (this.error) this.text(this.error.slice(0, this.cols), mx, y, C.red);
    this.text("↑↓ SELECT   ⏎ RUN   1-6 JUMP   OR TYPE A COMMAND", mx, this.H - my - 4, C.dim, 28);
  }

  pageLines() {
    const n = this.cols - 2, out = [];
    const P = (s, col = C.fg) => out.push([[s, col]]);
    const B = () => out.push([["", C.fg]]);
    switch (this.scene) {
      case "whoami":
        P("> whoami", C.amber); B();
        P(RESUME.name, C.hi); P(RESUME.title, C.dim); P(RESUME.location, C.dim); B();
        wrap(RESUME.summary, n).forEach((l) => P(l)); B();
        P("EDUCATION", C.amber); wrap(RESUME.education, n).forEach((l) => P(l)); B();
        P("PLAYWRIGHT · ZERO-FLAKE CI · 10 PARALLEL SHARDS", C.cyan);
        break;
      case "career":
        for (const j of RESUME.jobs) {
          out.push([[`${fmt(j.start)} → ${fmt(j.end)}  `, C.dim], [j.company, C.hi], [`  ${j.role.toUpperCase()}${j.place ? " · " + j.place.toUpperCase() : ""}`, C.amber]]);
          j.bullets.forEach((b) => wrap(b, n - 4).forEach((l, i) => out.push([[i ? "    " : "  + ", C.dim], [l, C.fg]])));
          out.push([["  [" + j.tags.join("] [") + "]", C.cyan]]); B();
        }
        break;
      case "projects":
        for (const p of RESUME.projects) {
          P(p.name, C.hi); P(p.url, C.cyan); wrap(p.text, n).forEach((l) => P(l)); B();
        }
        break;
      case "skills":
        for (const [k, v] of Object.entries(RESUME.skills)) {
          P(k, C.amber);
          wrap(v.join(" · "), n - 2).forEach((l) => P("  " + l)); B();
        }
        break;
      case "contact":
        P("> open channel", C.amber); B();
        P("Always happy to talk test automation, quality engineering", C.fg);
        P("or new opportunities.", C.fg); B();
        out.push([["  EMAIL     ", C.dim], [RESUME.links.email, C.cyan]]);
        out.push([["  LINKEDIN  ", C.dim], [RESUME.links.linkedin, C.cyan]]);
        out.push([["  GITHUB    ", C.dim], [RESUME.links.github, C.cyan]]);
        break;
    }
    return out;
  }

  drawPage() {
    const { mx, my, lh } = this;
    const label = MENU.find((m) => m.cmd === this.scene).label;
    this.bar(my + lh, label, "ESC = BACK ");
    const lines = this.pageLines();
    const visible = this.rows - 4;
    this.scroll = Math.min(this.scroll, Math.max(0, lines.length - visible));
    lines.slice(this.scroll, this.scroll + visible).forEach((l, i) => this.segs(l, mx, my + lh * (i + 3)));
    lines.forEach((l) => this.lines.push(l.map((s) => s[0]).join("")));
    if (lines.length > visible) {
      const pct = this.scroll / (lines.length - visible);
      this.text(`↕ ${Math.round(pct * 100)}%`, this.W - mx - 70, this.H - my - 4, C.dim, 28);
    }
    this.button(mx, this.H - my - 4, this.cw * 8, "◀ BACK", () => this.go("menu"), C.amber);
  }

  drawTests(now) {
    const { mx, my, lh } = this;
    this.bar(my + lh, "RUN_TESTS.BAT  --watch", this.running ? "RUNNING… " : "R = RERUN  ESC = BACK ");
    const scopeH = 150, visible = Math.floor((this.H - my * 2 - scopeH - lh * 3) / (lh - 6));
    const rows = this.log;
    const start = Math.max(0, Math.min(this.scroll, rows.length - visible));
    const view = rows.slice(this.running ? Math.max(0, rows.length - visible) : start, (this.running ? rows.length : start + visible));
    view.forEach((l, i) => this.segs(l, mx, my + lh * 2.6 + (lh - 6) * i));
    rows.forEach((l) => this.lines.push(l.map((s) => s[0]).join("")));

    // oscilloscope — noise follows the TRACKING knob; flashes red on failures
    const c = this.ctx, top = this.H - my - scopeH - 30, w = this.W - mx * 2;
    c.strokeStyle = C.dim; c.lineWidth = 2; c.strokeRect(mx, top, w, scopeH);
    for (let gx = 1; gx < 10; gx++) { c.fillStyle = "rgba(46,143,85,.35)"; c.fillRect(mx + (w / 10) * gx, top, 1, scopeH); }
    const failing = this.summary ? this.summary.failed > 0 : false;
    const noise = this.env.noise();
    c.beginPath();
    for (let i = 0; i <= w; i += 3) {
      const t = i / w;
      let yv = Math.sin(t * 24 + now / 180) * 0.35 + Math.sin(t * 7 - now / 400) * 0.2;
      yv += (Math.random() - 0.5) * noise * 1.6;
      if (failing && Math.floor(now / 250) % 2) yv = Math.max(-1, Math.min(1, yv * 2.2));
      const py = top + scopeH / 2 - yv * scopeH * 0.42;
      i ? c.lineTo(mx + i, py) : c.moveTo(mx + i, py);
    }
    c.strokeStyle = failing ? C.red : C.fg; c.lineWidth = 3; c.shadowColor = c.strokeStyle; c.shadowBlur = 12; c.stroke(); c.shadowBlur = 0;
    const snr = (40 - noise * 40).toFixed(1);
    this.text(`SNR ${snr} dB`, mx + 10, top + 30, C.dim, 26);
    if (this.summary) {
      const s = this.summary;
      const x = this.segs([["Tests: ", C.hi], [s.failed ? `${s.failed} failed, ` : "", C.red], [`${s.passed} passed`, C.fg], [`, ${s.total} total  (${s.ms}ms)`, C.dim]], mx, this.H - my + 6);
      this.lines.push(`Tests: ${s.failed} failed, ${s.passed} passed, ${s.total} total`);
      void x;
    }
  }

  plainText() { return (this.lines || []).join("\n"); }
}
