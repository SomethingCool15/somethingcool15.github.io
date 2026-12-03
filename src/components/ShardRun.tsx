"use client";
// A simulated nightly run across 10 parallel shards. Each dot is a test.
// Green = pass. Amber = flaky: the test gets fixed and re-runs. Coral = real failure: it stops and is raised as a bug.
// Mirrors a zero-tolerance support rota: either fix the test or raise the bug.
import { useEffect, useRef, useState } from "react";
import { cssVar, useCanvasSize, useInView, useLoop, useReducedMotion } from "@/lib/hooks";
import s from "./ShardRun.module.css";

const LANES = 10;
const NAMES = [
  "cancels 500 orders in a single batch", "amend respects trading limits", "restricted market rejects order",
  "L2 order book renders depth", "execution trader sees child orders", "desk visibility follows permissions",
  "currency pair list loads", "approval escalates over limit", "websocket reconnects after drop",
  "emulator streams market ticks", "bulk amend keeps sequence", "sales trader stages an order",
  "order blotter filters by status", "fills update average price", "API rejects stale quote",
  "audit trail records amend", "session expiry logs user out", "GBP/USD ticket pre-fills",
];

type Dot = { lane: number; x: number; v: number; st: "run" | "flaky" | "retry" | "fail" | "bug"; t: number; name: string; retried?: boolean };

export default function ShardRun() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [wrapRef, inView] = useInView<HTMLDivElement>("100px");
  const reduced = useReducedMotion();
  const size = useRef({ w: 0, h: 0 });
  const sim = useRef({ dots: [] as Dot[], spawn: Array(LANES).fill(0) as number[], passed: 0, retried: 0, bugs: 0, elapsed: 0, done: Array(LANES).fill(0) as number[] });
  const hover = useRef<{ x: number; y: number } | null>(null);
  const [stats, setStats] = useState({ passed: 0, retried: 0, bugs: 0, elapsed: 0 });
  const [tip, setTip] = useState<{ x: number; y: number; text: string; st: Dot["st"] } | null>(null);
  const colors = useRef<Record<string, string>>({});
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const read = () => (colors.current = {
      pass: cssVar("--pass"), flaky: cssVar("--flaky"), fail: cssVar("--fail"), line: cssVar("--line"),
      dim: cssVar("--dim"), muted: cssVar("--muted"), bg3: cssVar("--bg-3"), mono: cssVar("--font-geist-mono") || "monospace",
    });
    read();
    const vis = () => setVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", vis);
    return () => document.removeEventListener("visibilitychange", vis);
  }, []);

  const geo = () => {
    const { w, h } = size.current;
    const left = w < 560 ? 52 : 86, right = w < 560 ? 44 : 70;
    const top = 10, laneH = (h - top * 2) / LANES;
    return { w, h, x0: left, x1: w - right, top, laneH };
  };

  function step(dt: number) {
    const S = sim.current, g = geo();
    if (!g.w) return;
    S.elapsed += dt;
    for (let l = 0; l < LANES; l++) {
      S.spawn[l] -= dt;
      if (S.spawn[l] <= 0) {
        S.spawn[l] = 0.28 + Math.random() * 0.9;
        S.dots.push({ lane: l, x: g.x0, v: 0.1 + Math.random() * 0.08, st: "run", t: 0, name: NAMES[(Math.random() * NAMES.length) | 0] });
      }
    }
    const span = g.x1 - g.x0;
    for (const d of S.dots) {
      d.t += dt;
      if (d.st === "run") {
        d.x += d.v * span * dt;
        // per-second hazard rates → ~2.4% of tests flaky, ~1% real failures, independent of frame rate
        if (!d.retried && d.x > g.x0 + span * 0.3 && Math.random() < 0.0048 * dt) { d.st = "flaky"; d.t = 0; }
        else if (!d.retried && d.x > g.x0 + span * 0.4 && Math.random() < 0.0025 * dt) { d.st = "fail"; d.t = 0; }
      } else if (d.st === "flaky" && d.t > 0.45) { d.st = "retry"; d.t = 0; }
      else if (d.st === "retry") {
        d.x -= span * 1.4 * dt;
        if (d.x <= g.x0) { d.x = g.x0; d.st = "run"; d.t = 0; d.retried = true; S.retried++; }
      } else if (d.st === "fail" && d.t > 1.6) { d.st = "bug"; d.t = 0; S.bugs++; }
    }
    S.dots = S.dots.filter((d) => {
      if (d.st === "bug") return d.t < 1.1;
      if (d.x < g.x1) return true;
      S.passed++; S.done[d.lane]++; return false;
    });
  }

  function draw(now: number) {
    const c = canvas.current?.getContext("2d"); if (!c) return;
    const g = geo(), C = colors.current, S = sim.current;
    c.clearRect(0, 0, g.w, g.h);
    const hl = hover.current ? Math.floor((hover.current.y - g.top) / g.laneH) : -1;
    c.font = `500 ${g.w < 560 ? 10 : 11.5}px ${C.mono}`;
    c.textBaseline = "middle";
    for (let l = 0; l < LANES; l++) {
      const y = g.top + g.laneH * (l + 0.5);
      if (l === hl) { c.fillStyle = C.bg3; c.fillRect(0, y - g.laneH / 2, g.w, g.laneH); }
      c.fillStyle = l === hl ? C.muted : C.dim;
      c.fillText(g.w < 560 ? `#${String(l + 1).padStart(2, "0")}` : `shard ${String(l + 1).padStart(2, "0")}`, 8, y);
      // track
      c.strokeStyle = C.line; c.lineWidth = 1; c.setLineDash([2, 5]);
      c.beginPath(); c.moveTo(g.x0, y); c.lineTo(g.x1, y); c.stroke(); c.setLineDash([]);
      // tally at the finish line
      c.fillStyle = C.pass; c.globalAlpha = 0.75;
      c.textAlign = "right"; c.fillText(String(S.done[l]), g.w - 8, y); c.textAlign = "left"; c.globalAlpha = 1;
    }
    // finish line
    c.strokeStyle = C.line; c.beginPath(); c.moveTo(g.x1 + 6, g.top); c.lineTo(g.x1 + 6, g.h - g.top); c.stroke();

    for (const d of S.dots) {
      const y = g.top + g.laneH * (d.lane + 0.5);
      if (d.st === "bug") { // the failure leaves the lane as a bug ticket
        const a = Math.max(0, 1 - d.t / 1.1), by = y - d.t * 34;
        c.globalAlpha = a; c.fillStyle = C.fail;
        c.beginPath(); c.roundRect(d.x - 15, by - 8, 30, 16, 4); c.fill();
        c.fillStyle = "#0d0e0c"; c.textAlign = "center"; c.fillText("BUG", d.x, by + 0.5); c.textAlign = "left";
        c.globalAlpha = 1; continue;
      }
      const col = d.st === "flaky" || d.st === "retry" ? C.flaky : d.st === "fail" ? C.fail : C.pass;
      // trail
      const trail = d.st === "retry" ? -26 : 18;
      const grd = c.createLinearGradient(d.x - trail, y, d.x, y);
      grd.addColorStop(0, "transparent"); grd.addColorStop(1, col);
      c.strokeStyle = grd; c.globalAlpha = 0.5; c.lineWidth = 2;
      c.beginPath(); c.moveTo(d.x - trail, y); c.lineTo(d.x, y); c.stroke(); c.globalAlpha = 1;
      // head
      c.fillStyle = col; c.beginPath(); c.arc(d.x, y, d.st === "fail" ? 4 : 2.6, 0, Math.PI * 2); c.fill();
      if (d.st === "fail") { // pulse ring while it's triaged
        const r = 5 + ((now / 1000) % 0.6) * 22;
        c.strokeStyle = col; c.globalAlpha = Math.max(0, 1 - r / 18); c.lineWidth = 1.5;
        c.beginPath(); c.arc(d.x, y, r, 0, Math.PI * 2); c.stroke(); c.globalAlpha = 1;
      }
      if (d.retried && d.st === "run" && d.t < 0.6) { // flash when a fixed test re-enters
        c.strokeStyle = C.pass; c.globalAlpha = 1 - d.t / 0.6; c.lineWidth = 2;
        c.beginPath(); c.arc(d.x, y, 4 + d.t * 26, 0, Math.PI * 2); c.stroke(); c.globalAlpha = 1;
      }
    }
  }

  const warmed = useRef(false);
  useCanvasSize(canvas, (w, h) => {
    size.current = { w, h };
    if (!warmed.current && !reduced) { // warm start: ~12s already elapsed, so lanes and counters aren't empty
      warmed.current = true;
      for (let i = 0; i < 720; i++) step(1 / 60);
      const S = sim.current; setStats({ passed: S.passed, retried: S.retried, bugs: S.bugs, elapsed: S.elapsed });
    }
    if (reduced) { // static snapshot: simulate ~9s of the run, then draw once
      sim.current.elapsed = 0;
      for (let i = 0; i < 540; i++) step(1 / 60);
      setStats({ passed: sim.current.passed, retried: sim.current.retried, bugs: sim.current.bugs, elapsed: sim.current.elapsed });
    }
    draw(performance.now());
  });


  const acc = useRef(0);
  useLoop(inView && visible && !reduced, (now, dt) => {
    step(dt); draw(now);
    acc.current += dt;
    if (acc.current > 0.25) {
      acc.current = 0;
      const S = sim.current; setStats({ passed: S.passed, retried: S.retried, bugs: S.bugs, elapsed: S.elapsed });
      if (hover.current) updateTip();
    }
  });

  function updateTip() {
    const h = hover.current, g = geo();
    if (!h) return setTip(null);
    const lane = Math.floor((h.y - g.top) / g.laneH);
    let best: Dot | null = null, bd = 40;
    for (const d of sim.current.dots) if (d.lane === lane && d.st !== "bug" && Math.abs(d.x - h.x) < bd) { bd = Math.abs(d.x - h.x); best = d; }
    if (!best) return setTip(null);
    setTip({ x: best.x, y: g.top + g.laneH * (lane + 0.5), text: best.name, st: best.st });
  }

  const mm = Math.floor(stats.elapsed / 60), ss = Math.floor(stats.elapsed % 60);
  return (
    <div className={s.card} ref={wrapRef}>
      <div className={s.head}>
        <span className={s.live}><i aria-hidden /> nightly run <span className={s.sim}>· simulated</span></span>
        <dl className={s.stats} aria-live="off">
          <div><dt>passed</dt><dd className={s.pass}>{stats.passed.toLocaleString()}</dd></div>
          <div><dt>flaky → test fixed</dt><dd className={s.flaky}>{stats.retried}</dd></div>
          <div><dt>failed → bug raised</dt><dd className={s.fail}>{stats.bugs}</dd></div>
          <div className={s.hideSm}><dt>elapsed</dt><dd>{String(mm).padStart(2, "0")}:{String(ss).padStart(2, "0")}</dd></div>
        </dl>
      </div>
      <div className={s.stage}>
        <canvas
          ref={canvas}
          className={s.canvas}
          role="img"
          aria-label="Animated, simulated test run across ten parallel shards. Each test travels along its shard: flaky tests are fixed and re-run, and real failures are raised as bugs."
          onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); hover.current = { x: e.clientX - r.left, y: e.clientY - r.top }; updateTip(); }}
          onPointerLeave={() => { hover.current = null; setTip(null); }}
        />
        {tip && (
          <div className={s.tip} style={{ left: tip.x, top: tip.y }} data-st={tip.st}>
            <b>{tip.st === "fail" ? "✕" : tip.st === "flaky" || tip.st === "retry" ? "↻" : "✓"}</b> {tip.text}
          </div>
        )}
      </div>
      <p className={s.legend}>
        <span><i className={s.pass} /> pass</span>
        <span><i className={s.flaky} /> flaky: fix the test, re-run</span>
        <span><i className={s.fail} /> real failure: raise the bug</span>
        <span className={s.hideSm}>Hover a shard to read its tests.</span>
      </p>
    </div>
  );
}
