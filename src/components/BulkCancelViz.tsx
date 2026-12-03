"use client";
// Before: the API cancels orders one at a time and runs past the ~20s websocket window.
// After: one request carrying the whole list.
import { useEffect, useRef, useState } from "react";
import { cssVar, useCanvasSize, useInView, useLoop, useReducedMotion } from "@/lib/hooks";
import s from "./Viz.module.css";

const ORDERS = 300, PER = 0.08, WINDOW = 20, AXIS = 26, BATCH = 1.4; // seconds (illustrative except WINDOW)

export default function BulkCancelViz() {
  const ref = useRef<HTMLCanvasElement>(null);
  const [wrap, inView] = useInView<HTMLDivElement>("-15% 0px");
  const reduced = useReducedMotion();
  const size = useRef({ w: 0, h: 0 });
  const t = useRef(0);
  const [simT, setSimT] = useState(0);
  const C = useRef<Record<string, string>>({});

  useEffect(() => {
    C.current = { pass: cssVar("--pass"), fail: cssVar("--fail"), line: cssVar("--line"), line2: cssVar("--line-2"), dim: cssVar("--dim"), muted: cssVar("--muted"), text: cssVar("--text"), mono: cssVar("--font-geist-mono") };
  }, []);

  function draw() {
    const c = ref.current?.getContext("2d"); if (!c) return;
    const { w, h } = size.current, col = C.current;
    const x0 = 8, x1 = w - 8, px = (sec: number) => x0 + (sec / AXIS) * (x1 - x0);
    const now = reduced ? AXIS : t.current;
    c.clearRect(0, 0, w, h);
    c.font = `500 11px ${col.mono}`; c.textBaseline = "middle";

    // axis
    const ay = h - 18;
    c.strokeStyle = col.line; c.lineWidth = 1; c.beginPath(); c.moveTo(x0, ay - 10); c.lineTo(x1, ay - 10); c.stroke();
    c.fillStyle = col.dim; c.textAlign = "center";
    for (let sec = 0; sec <= 25; sec += 5) { c.fillText(`${sec}s`, Math.min(px(sec), x1 - 10), ay + 2); c.fillRect(px(sec), ay - 13, 1, 6); }

    // websocket window
    const wx = px(WINDOW);
    c.fillStyle = "rgba(255,111,94,.07)"; c.fillRect(wx, 6, x1 - wx, ay - 18);
    c.strokeStyle = col.fail; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(wx, 6); c.lineTo(wx, ay - 10); c.stroke(); c.setLineDash([]);
    c.fillStyle = col.fail; c.textAlign = "right"; c.fillText("websocket closes at ~20s →", wx - 8, 16);

    const rows = [{ y: h * 0.34, label: "before · one request per order" }, { y: h * 0.66, label: "after · one request, whole list" }];
    c.textAlign = "left";
    rows.forEach((r) => { c.fillStyle = col.muted; c.fillText(r.label, x0, r.y - 20); });

    // before: sequential slivers
    const rowH = 16, by = rows[0].y - rowH / 2;
    const sent = Math.min(ORDERS, Math.floor(now / PER));
    const cutoff = Math.floor(WINDOW / PER);
    for (let i = 0; i < ORDERS; i++) {
      const sx = px(i * PER), ex = px((i + 1) * PER) - 0.6;
      if (i < Math.min(sent, cutoff)) { c.fillStyle = col.pass; c.globalAlpha = 0.55 + 0.45 * ((i % 4) / 4); c.fillRect(sx, by, Math.max(0.6, ex - sx), rowH); }
      else if (now > WINDOW && i >= cutoff) { c.globalAlpha = 1; c.strokeStyle = col.line2; c.strokeRect(sx + 0.5, by + 0.5, Math.max(0.5, ex - sx - 1), rowH - 1); }
    }
    c.globalAlpha = 1;
    if (now > WINDOW) {
      c.fillStyle = col.fail;
      c.beginPath(); c.roundRect(wx - 82, by - 4, 76, rowH + 8, 6); c.fill();
      c.fillStyle = "#0d0e0c"; c.textAlign = "center"; c.fillText("TIMED OUT", wx - 44, by + rowH / 2); c.textAlign = "left";
    }

    // after: a single batched request
    const ay2 = rows[1].y - rowH / 2;
    const done = Math.min(now, BATCH);
    c.fillStyle = col.pass; c.beginPath(); c.roundRect(px(0), ay2, Math.max(2, px(done) - px(0)), rowH, 4); c.fill();
    if (now >= BATCH) { c.fillStyle = col.pass; c.fillText(`✓ all ${ORDERS} cancelled`, px(BATCH) + 10, ay2 + rowH / 2); }
  }

  useCanvasSize(ref, (w, h) => { size.current = { w, h }; draw(); });
  useLoop(inView && !reduced && simT < AXIS, (_n, dt) => {
    t.current = Math.min(AXIS, t.current + dt * 6.5); // ~4s to play 26s
    setSimT(t.current); draw();
  });

  const sentNow = Math.min(Math.floor(Math.min(reduced ? AXIS : simT, WINDOW) / PER), ORDERS);
  return (
    <div className={s.viz} ref={wrap}>
      <div className={s.vizHead}>
        <span>bulk cancel · {ORDERS} orders</span>
        <span className={s.counter}>{sentNow}/{ORDERS} sent before the socket closed</span>
      </div>
      <canvas ref={ref} className={s.canvas} style={{ height: 230 }} role="img"
        aria-label={`Timeline. Before the fix, ${ORDERS} orders are cancelled one request at a time, so only ${WINDOW / PER} finish before the websocket closes at about 20 seconds and the rest time out. After the fix, one request carries the whole list and finishes in about a second.`} />
      <div className={s.vizFoot}>
        <span>Illustrative timings. The ~20s window is the real constraint.</span>
        <button className={s.replay} onClick={() => { t.current = 0; setSimT(0); draw(); }} disabled={reduced}>↺ replay</button>
      </div>
    </div>
  );
}
