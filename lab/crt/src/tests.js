// Real assertions against the live prototype. Knobs on the monitor can break them.
import { C } from "./terminal.js";
import { RESUME } from "./data.js";

class AssertionError extends Error {
  constructor(matcher, expected, received) { super(matcher); this.matcher = matcher; this.expected = expected; this.received = received; }
}
const expect = (received) => ({
  toBeGreaterThanOrEqual: (e) => { if (!(received >= e)) throw new AssertionError("toBeGreaterThanOrEqual", `>= ${e}`, received); },
  toBeLessThan: (e) => { if (!(received < e)) throw new AssertionError("toBeLessThan", `< ${e}`, received); },
  toBe: (e) => { if (received !== e) throw new AssertionError("toBe", e, received); },
  toEqual: (e) => { const a = JSON.stringify(received), b = JSON.stringify(e); if (a !== b) throw new AssertionError("toEqual", b, a); },
});

// --- colour maths (WCAG 2.x relative luminance) ---
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
export const HAZE = [0.42, 0.5, 0.45]; // must match the shader
export function contrastRatio(haze) {
  const mix = (c) => c.map((v, i) => v * (1 - haze) + HAZE[i] * haze);
  const a = lum(mix(hex(C.fg))), b = lum(mix(hex(C.bg)));
  return +((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)).toFixed(2);
}

export function makeSuite(env) {
  return [
    ["display/", "phosphor text contrast ≥ 4.5:1 (WCAG AA)", () =>
      expect(contrastRatio(env.haze())).toBeGreaterThanOrEqual(4.5)],
    ["display/", "vertical hold is locked (no frame roll)", () =>
      expect(+Math.abs(env.rollSpeed()).toFixed(2)).toBe(0)],
    ["signal/", "signal-to-noise ratio ≥ 20 dB", () =>
      expect(+(40 - env.noise() * 40).toFixed(1)).toBeGreaterThanOrEqual(20)],
    ["render/", "GPU presented a frame in the last 500ms", () =>
      expect(Math.round(performance.now() - env.lastFrame())).toBeLessThan(500)],
    ["data/", "career timeline is chronological with no overlaps", () => {
      const spans = RESUME.jobs.map((j) => [j.start, j.end ?? "9999-12"]).reverse();
      const bad = spans.filter((s, i) => i && s[0] < spans[i - 1][1]).map((s) => s[0]);
      expect(bad).toEqual([]);
    }],
    ["a11y/", "screen-reader mirror matches the CRT buffer", () =>
      expect(env.mirrorText() === env.screenText()).toBe(true)],
    ["a11y/", "VT323 phosphor font is loaded", () =>
      expect(document.fonts.check('34px "VT323"')).toBe(true)],
    ["a11y/", "prefers-reduced-motion is honoured", () => {
      const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
      expect(reduce ? env.motion() === 0 : true).toBe(true);
    }],
  ];
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function runSuite(env, onRow) {
  const t0 = performance.now();
  const suite = makeSuite(env);
  let passed = 0, failed = 0, lastSuite = null;
  onRow([["$ npx gt-test --watch", C.amber]]);
  onRow([["", C.fg]]);
  for (const [file, name, fn] of suite) {
    await sleep(140 * (env.motion() || 0.01));
    if (file !== lastSuite) { onRow([[" RUNS ", C.amber], [file + "*.spec", C.dim]]); lastSuite = file; }
    const s = performance.now();
    try {
      fn(); passed++;
      onRow([["  ✓ ", C.fg], [name, C.fg], [` (${Math.max(1, Math.round(performance.now() - s))} ms)`, C.dim]]);
      env.pulse(false);
    } catch (e) {
      failed++;
      env.pulse(true);
      onRow([["  ✕ ", C.red], [name, C.red]]);
      if (e instanceof AssertionError) {
        onRow([["      expect(", C.dim], ["received", C.red], [`).${e.matcher}(`, C.dim], ["expected", C.fg], [")", C.dim]]);
        onRow([["      Expected: ", C.dim], [String(e.expected), C.fg]]);
        onRow([["      Received: ", C.dim], [String(e.received), C.red]]);
      } else onRow([["      " + e.message, C.red]]);
      const frames = (e.stack || "").split("\n").filter((l) => /tests\.js/.test(l));
      const frame = frames[1] || frames[0] || ""; // [0] is the matcher, [1] is the spec
      const at = frame.replace(/^\s*at\s*/, "").replace(/https?:\/\/[^/]+\//, "").replace(/\?[^:]*/, "").trim();
      if (at) onRow([["      at " + at.slice(0, 60), "#3E6B50"]]);
    }
  }
  return { passed, failed, total: suite.length, ms: Math.round(performance.now() - t0) };
}
