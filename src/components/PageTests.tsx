"use client";
// Real checks against this page, reported Playwright-style. The sabotage switches really break
// the page; watch mode re-runs the suite when they change.
import { useCallback, useEffect, useRef, useState } from "react";
import { statusStore, useStatus, type Check } from "@/lib/status";
import s from "./PageTests.module.css";

// ---------- web-vitals collectors (start as early as the component mounts; buffered) ----------
const vitals = { cls: 0, lcp: 0 };
if (typeof window !== "undefined" && "PerformanceObserver" in window) {
  try {
    new PerformanceObserver((l) => { for (const e of l.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean })[]) if (!e.hadRecentInput) vitals.cls += e.value; })
      .observe({ type: "layout-shift", buffered: true });
    new PerformanceObserver((l) => { const e = l.getEntries().at(-1); if (e) vitals.lcp = e.startTime; })
      .observe({ type: "largest-contentful-paint", buffered: true });
  } catch { /* unsupported browser: those checks will report it */ }
}

// ---------- colour maths (WCAG 2.x) ----------
const rgb = (css: string) => (css.match(/[\d.]+/g) || ["0", "0", "0"]).slice(0, 3).map(Number);
const lum = (c: number[]) => {
  const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a: number[], b: number[]) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

type Result = { ok: boolean; expected?: string; received?: string };
type Spec = { file: string; line: number; name: string; run: () => Result };

const SPECS: Spec[] = [
  { file: "a11y.spec.ts", line: 8, name: "body text contrast is at least 4.5:1", run: () => {
    const bg = rgb(getComputedStyle(document.body).backgroundColor);
    const samples = [...document.querySelectorAll<HTMLElement>("[data-contrast]")];
    const worst = Math.min(...samples.map((el) => ratio(rgb(getComputedStyle(el).color), bg)));
    return { ok: worst >= 4.5, expected: "≥ 4.50", received: worst.toFixed(2) };
  } },
  { file: "a11y.spec.ts", line: 19, name: "headings never skip a level", run: () => {
    const hs = [...document.querySelectorAll("h1,h2,h3,h4,h5,h6")].map((h) => +h.tagName[1]);
    for (let i = 1; i < hs.length; i++) if (hs[i] - hs[i - 1] > 1) return { ok: false, expected: `h${hs[i - 1]} → h${hs[i - 1] + 1}`, received: `h${hs[i - 1]} → h${hs[i]}` };
    return { ok: true };
  } },
  { file: "a11y.spec.ts", line: 27, name: "every canvas has an accessible name", run: () => {
    const bad = [...document.querySelectorAll("canvas")].filter((c) => !c.getAttribute("aria-label") && c.getAttribute("aria-hidden") !== "true");
    return { ok: !bad.length, expected: "0 unnamed", received: `${bad.length} unnamed` };
  } },
  { file: "layout.spec.ts", line: 6, name: "no horizontal overflow", run: () => {
    const sw = document.documentElement.scrollWidth, cw = document.documentElement.clientWidth;
    return { ok: sw <= cw, expected: `scrollWidth ≤ ${cw}px`, received: `${sw}px` };
  } },
  { file: "nav.spec.ts", line: 4, name: "every nav link lands on a section", run: () => {
    const missing = [...document.querySelectorAll<HTMLAnchorElement>("[data-nav] a[href^='#']")].map((a) => a.getAttribute("href")!).filter((h) => !document.querySelector(h));
    return { ok: !missing.length, expected: "[]", received: JSON.stringify(missing) };
  } },
  { file: "links.spec.ts", line: 5, name: "external links open with rel=noopener", run: () => {
    const bad = [...document.querySelectorAll<HTMLAnchorElement>("a[target=_blank]")].filter((a) => !/noopener/.test(a.rel));
    return { ok: !bad.length, expected: "0 unsafe", received: `${bad.length} unsafe` };
  } },
  { file: "vitals.spec.ts", line: 9, name: "cumulative layout shift below 0.1", run: () =>
    ({ ok: vitals.cls < 0.1, expected: "< 0.100", received: vitals.cls.toFixed(3) }) },
  { file: "vitals.spec.ts", line: 14, name: "largest contentful paint under 2.5s", run: () =>
    ({ ok: vitals.lcp > 0 && vitals.lcp < 2500, expected: "< 2500ms", received: vitals.lcp ? `${Math.round(vitals.lcp)}ms` : "not reported" }) },
  { file: "vitals.spec.ts", line: 20, name: "page weight under 1 MB", run: () => {
    const entries = [...performance.getEntriesByType("navigation"), ...performance.getEntriesByType("resource")] as PerformanceResourceTiming[];
    const kb = entries.reduce((n, e) => n + (e.transferSize || 0), 0) / 1024;
    return { ok: kb < 1024, expected: "< 1024 KB", received: `${Math.round(kb)} KB` };
  } },
  { file: "motion.spec.ts", line: 3, name: "animations respect prefers-reduced-motion", run: () => {
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) return { ok: true };
    const long = document.getAnimations().filter((a) => Number(a.effect?.getTiming().duration) > 1);
    return { ok: !long.length, expected: "0 running", received: `${long.length} running` };
  } },
];

const SABOTAGE = [
  { key: "contrast", label: "Mute the contrast", hint: "dims every text colour token" },
  { key: "heading", label: "Skip a heading level", hint: "injects an <h4> straight after an <h2>" },
  { key: "overflow", label: "Overflow the page", hint: "adds a 150vw wide row" },
  { key: "nav", label: "Break a nav link", hint: "points “Work” at #nowhere" },
];

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function PageTests() {
  const { checks, running, sabotage } = useStatus();
  const [started, setStarted] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const runId = useRef(0);
  const panel = useRef<HTMLElement>(null);

  const run = useCallback(async () => {
    const id = ++runId.current;
    statusStore.set({ running: true, checks: [] });
    const t0 = performance.now();
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const out: Check[] = [];
    for (const spec of SPECS) {
      if (!reduced) await wait(70);
      if (id !== runId.current) return; // superseded by a newer run
      const s0 = performance.now();
      let r: Result;
      try { r = spec.run(); } catch (e) { r = { ok: false, expected: "no error", received: String(e) }; }
      out.push({ name: spec.name, ok: r.ok, expected: r.expected, received: r.received, at: `${spec.file}:${spec.line}`, ms: Math.max(1, Math.round(performance.now() - s0)) });
      statusStore.set({ checks: [...out] });
    }
    setElapsed(Math.round(performance.now() - t0));
    statusStore.set({ running: false, runId: id });
  }, []);

  const applySabotage = useCallback((key: string) => {
    const set = new Set(statusStore.get().sabotage);
    const on = !set.has(key);
    if (on) set.add(key); else set.delete(key);
    const html = document.documentElement;
    if (key === "contrast") html.dataset.sabotage = [...set].filter((k) => k === "contrast").join(" ") || "";
    if (key === "heading") {
      const anchor = panel.current?.querySelector("h2");
      document.getElementById("sabotage-h4")?.remove();
      if (on && anchor) anchor.insertAdjacentHTML("afterend", `<h4 id="sabotage-h4" class="${s.injected}">An h4, straight after an h2 (sabotaged)</h4>`);
    }
    if (key === "overflow") {
      document.getElementById("sabotage-overflow")?.remove();
      if (on) panel.current?.firstElementChild?.insertAdjacentHTML("beforeend", `<div id="sabotage-overflow" class="${s.overflow}">this row is 150vw wide →→→</div>`);
    }
    if (key === "nav") {
      const a = document.querySelector<HTMLAnchorElement>("[data-nav] a[data-section='work']");
      if (a) a.setAttribute("href", on ? "#nowhere" : "#work");
    }
    statusStore.set({ sabotage: set });
    run();
  }, [run]);

  const cleanse = () => { for (const k of statusStore.get().sabotage) applySabotage(k); if (!statusStore.get().sabotage.size) run(); };

  // first run when the panel scrolls into view, or when asked from the nav / ⌘K
  useEffect(() => {
    const el = panel.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting && !started) { setStarted(true); run(); } }, { rootMargin: "-20% 0px" });
    io.observe(el);
    const onRun = () => { setStarted(true); run(); };
    const onSab = (e: Event) => applySabotage((e as CustomEvent<string>).detail);
    window.addEventListener("pagetests:run", onRun); window.addEventListener("pagetests:sabotage", onSab);
    // also run once quietly after load so the nav pill has a status
    const idle = setTimeout(() => { if (!statusStore.get().checks.length) run(); }, 2500);
    return () => { io.disconnect(); window.removeEventListener("pagetests:run", onRun); window.removeEventListener("pagetests:sabotage", onSab); clearTimeout(idle); };
  }, [run, applySabotage, started]);

  const failed = checks.filter((c) => !c.ok).length, passed = checks.length - failed;

  return (
    <section id="tests" ref={panel} className={s.section} aria-labelledby="tests-title">
      <div className="wrap">
        <div className={s.intro}>
          <p className="eyebrow">04 · Proof</p>
          <h2 id="tests-title">Don&apos;t take my word for it. <em className="serif">Test this page.</em></h2>
          <p className={s.lead} data-contrast>
            These are real checks running in your browser against the page you&apos;re reading: accessibility, layout, links and Core Web Vitals.
            Then break it on purpose and watch the right tests catch it.
          </p>
        </div>

        <div className={s.grid}>
          <div className={s.panel}>
            <div className={s.panelHead}>
              <span className={s.cmd}>$ npx playwright test <span>--project=this-page</span></span>
              <button className={s.run} onClick={run} disabled={running}>{running ? "running…" : "▶ run"}</button>
            </div>
            <div className={s.panelBody} aria-live="polite" aria-busy={running}>
              <p className={s.dim}>Running {SPECS.length} tests using 1 worker</p>
              <ol className={s.list}>
                {checks.map((c, i) => (
                  <li key={c.name} className={c.ok ? s.ok : s.bad}>
                    <span className={s.mark}>{c.ok ? "✓" : "✘"}</span>
                    <span className={s.idx}>{String(i + 1).padStart(2, " ")}</span>
                    <span className={s.file}>{c.at} ›</span> {c.name} <span className={s.dim}>({c.ms}ms)</span>
                    {!c.ok && (
                      <div className={s.diff}>
                        <div>Expected: <b className={s.exp}>{c.expected}</b></div>
                        <div>Received: <b className={s.rec}>{c.received}</b></div>
                      </div>
                    )}
                  </li>
                ))}
              </ol>
              {!running && checks.length === SPECS.length && (
                <p className={s.summary}>
                  {failed ? <span className={s.badText}>{failed} failed</span> : null}
                  {failed ? <span className={s.dim}> · </span> : null}
                  <span className={s.okText}>{passed} passed</span> <span className={s.dim}>({elapsed}ms)</span>
                </p>
              )}
            </div>
          </div>

          <div className={s.side}>
            <h3 className={s.sideTitle}>Sabotage</h3>
            <p className={s.sideLead}>Each switch really changes the page. Watch mode re-runs the suite.</p>
            <div className={s.switches}>
              {SABOTAGE.map((x) => (
                <button key={x.key} className={s.switch} role="switch" aria-checked={sabotage.has(x.key)} onClick={() => applySabotage(x.key)}>
                  <span className={s.knob} aria-hidden />
                  <span><b>{x.label}</b><small>{x.hint}</small></span>
                </button>
              ))}
            </div>
            <button className={s.cleanse} onClick={cleanse} disabled={!sabotage.size}>Restore everything</button>
            <p className={s.note}>The site&apos;s own Playwright suite runs the same idea in CI.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
