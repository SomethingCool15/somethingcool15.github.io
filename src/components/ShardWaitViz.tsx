"use client";
// "What my dashboards look like": a rolling Gantt of 10 shards, showing time spent waiting
// for a runner (amber) vs running tests (green), plus a Loki-style log tail. Illustrative data.
import { useEffect, useRef, useState } from "react";
import { cssVar, useCanvasSize, useInView, useLoop, useReducedMotion } from "@/lib/hooks";
import s from "./Viz.module.css";

const SHARDS = 10, WINDOW = 60, STARVED = 6;
type Seg = { a: number; b: number; kind: "wait" | "run" };
const TESTS = ["amend respects limits", "bulk cancel batches", "L2 depth updates", "child orders visible", "stale quote rejected", "blotter filters", "permissions hide desk"];

function makeShard(): Seg[] {
  const segs: Seg[] = []; let t = -WINDOW - Math.random() * 10;
  while (t < 400) {
    const wait = Math.random() < 0.12 ? 6 + Math.random() * 6 : 0.4 + Math.random() * 2.8;
    segs.push({ a: t, b: t + wait, kind: "wait" }); t += wait;
    const run = 6 + Math.random() * 10;
    segs.push({ a: t, b: t + run, kind: "run" }); t += run;
  }
  return segs;
}

export default function ShardWaitViz() {
  const ref = useRef<HTMLCanvasElement>(null);
  const [wrap, inView] = useInView<HTMLDivElement>("100px");
  const reduced = useReducedMotion();
  const size = useRef({ w: 0, h: 0 });
  const now = useRef(0);
  const shards = useRef<Seg[][]>([]);
  const C = useRef<Record<string, string>>({});
  const [p95, setP95] = useState(0);
  const [starved, setStarved] = useState(0);
  const [logs, setLogs] = useState<{ id: number; shard: number; test: string; dur: string; warn: boolean }[]>([]);

  useEffect(() => {
    C.current = { pass: cssVar("--pass"), flaky: cssVar("--flaky"), fail: cssVar("--fail"), line: cssVar("--line"), dim: cssVar("--dim"), mono: cssVar("--font-geist-mono") };
    shards.current = Array.from({ length: SHARDS }, makeShard);
  }, []);

  function stats() {
    const waits: number[] = []; let st = 0;
    for (const segs of shards.current) for (const g of segs) if (g.kind === "wait" && g.b <= now.current && g.b > now.current - WINDOW) { waits.push(g.b - g.a); if (g.b - g.a > STARVED) st++; }
    waits.sort((a, b) => a - b);
    setP95(waits.length ? waits[Math.min(waits.length - 1, Math.floor(waits.length * 0.95))] : 0);
    setStarved(st);
  }

  function draw() {
    const c = ref.current?.getContext("2d"); if (!c || !shards.current.length) return;
    const { w, h } = size.current, col = C.current;
    const x0 = 44, x1 = w - 10, top = 8, rowH = (h - top - 22) / SHARDS;
    const px = (t: number) => x0 + ((t - (now.current - WINDOW)) / WINDOW) * (x1 - x0);
    c.clearRect(0, 0, w, h);
    c.font = `500 10.5px ${col.mono}`; c.textBaseline = "middle";
    shards.current.forEach((segs, i) => {
      const y = top + i * rowH;
      c.fillStyle = col.dim; c.textAlign = "left"; c.fillText(`s${String(i + 1).padStart(2, "0")}`, 6, y + rowH / 2);
      for (const g of segs) {
        if (g.b < now.current - WINDOW || g.a > now.current) continue;
        const a = Math.max(x0, px(g.a)), b = Math.min(x1, px(Math.min(g.b, now.current)));
        if (b <= a) continue;
        if (g.kind === "run") { c.fillStyle = col.pass; c.globalAlpha = 0.75; c.fillRect(a, y + 3, b - a - 1, rowH - 6); }
        else {
          const long = g.b - g.a > STARVED;
          c.globalAlpha = 1; c.fillStyle = long ? "rgba(255,111,94,.22)" : "rgba(243,184,75,.18)";
          c.fillRect(a, y + 3, b - a - 1, rowH - 6);
          if (long) { c.strokeStyle = col.fail; c.lineWidth = 1; c.strokeRect(a + 0.5, y + 3.5, b - a - 2, rowH - 7); }
        }
      }
      c.globalAlpha = 1;
    });
    // time axis
    c.fillStyle = col.dim; c.textAlign = "center";
    for (let k = 0; k <= 60; k += 15) c.fillText(k === 60 ? "now" : `-${60 - k}s`, x0 + (k / 60) * (x1 - x0) - (k === 60 ? 12 : 0), h - 9);
  }

  useCanvasSize(ref, (w, h) => {
    size.current = { w, h };
    if (reduced) { now.current = 90; stats(); } // static snapshot
    draw();
  });

  const timers = useRef({ acc: 0, log: 0, id: 0 });
  useLoop(inView && !reduced, (_t, dt) => {
    now.current += dt * 2.2; draw();
    const T = timers.current; T.acc += dt; T.log += dt;
    if (T.acc > 0.5) { T.acc = 0; stats(); }
    if (T.log > 0.7) {
      T.log = 0; const id = ++T.id;
      const shard = 1 + Math.floor(Math.random() * SHARDS), warn = Math.random() < 0.15;
      setLogs((l) => [...l.slice(-5), { id, shard, test: TESTS[(Math.random() * TESTS.length) | 0], dur: (2 + Math.random() * 9).toFixed(1), warn }]);
    }
  });

  return (
    <div className={s.viz} ref={wrap}>
      <div className={s.vizHead}>
        <span>ci · runner wait by shard</span>
        <span className={s.chips}>
          <span>p95 wait <b className={s.counter}>{p95.toFixed(1)}s</b></span>
          <span>starved <b className={s.counter} style={{ color: starved ? "var(--fail)" : undefined }}>{starved}</b></span>
        </span>
      </div>
      <canvas ref={ref} className={s.canvas} style={{ height: 210 }} role="img"
        aria-label="Illustrative dashboard: ten CI shards over the last minute, showing time spent waiting for a runner in amber and running tests in green. Waits over six seconds are outlined in red as runner starvation." />
      <div className={s.logs} aria-hidden>
        {logs.map((l) => (
          <div key={l.id} className={s.log}>
            <b>{l.warn ? <span className={s.warn}>warn</span> : <span className={s.ok}>info</span>}</b> shard=<b>{String(l.shard).padStart(2, "0")}</b>{" "}
            {l.warn ? <>msg=&quot;waiting for runner&quot; queued=<b>{l.dur}s</b></> : <>test=&quot;{l.test}&quot; status=<span className={s.ok}>passed</span> duration=<b>{l.dur}s</b></>}
          </div>
        ))}
      </div>
      <div className={s.vizFoot}><span>Illustrative data, shaped like the Grafana and Loki boards I build.</span></div>
    </div>
  );
}
