"use client";
// Original pixel-art scene for Your Ninja Chapter: a night market street, lantern light,
// falling petals and a ninja on patrol. Drawn at 200×90 art pixels, scaled with nearest-neighbour.
import { useEffect, useRef } from "react";
import { useInView, useLoop, useReducedMotion } from "@/lib/hooks";

const W = 200, H = 90, GROUND = 74;
const P: Record<string, string> = {
  k: "#07080d", N: "#23283a", n: "#3a4160", S: "#f0c29a", R: "#e0484f", m: "#9aa6bd", w: "#f4efe2",
};
const BODY = [
  "................",
  ".....kkkkkk.....",
  "....kNNNNNNk....",
  "...kNNNNNNNNk...",
  "RRRkmmmmmmmmk...",
  "..RkNNNSSSSSk...",
  "...kNNNSkSkSk...",
  "...kNNNNNNNNk...",
  "....kNNNNNNk....",
  "...kkRRRRRRkk...",
  "..kNNNNNNNNNNk..",
  "..kNnNNNNNNnNk..",
  "...kNNNNNNNNk...",
  "...knnnnnnnnk...",
];
const LEGS = [["...kNNk..kNNk...", "...kkkk..kkkk..."], ["....kNNkkNNk....", "....kkkk.kkkk..."]];

function bake(rows: string[], flip = false) {
  const c = document.createElement("canvas"); c.width = 16; c.height = rows.length;
  const x = c.getContext("2d")!;
  rows.forEach((r, j) => [...(flip ? [...r].reverse().join("") : r)].forEach((ch, i) => { if (P[ch]) { x.fillStyle = P[ch]; x.fillRect(i, j, 1, 1); } }));
  return c;
}
const hash = (n: number) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };

export default function NinjaScene() {
  const ref = useRef<HTMLCanvasElement>(null);
  const [wrap, inView] = useInView<HTMLDivElement>("100px");
  const reduced = useReducedMotion();
  const sprites = useRef<HTMLCanvasElement[][]>([]);
  const state = useRef({ x: 30, dir: 1, jump: -1, petals: Array.from({ length: 26 }, (_, i) => ({ x: hash(i) * W, y: hash(i + 50) * H, s: 0.4 + hash(i + 9) * 0.6 })) });

  useEffect(() => {
    sprites.current = [0, 1].map((f) => [bake([...BODY, ...LEGS[f]]), bake([...BODY, ...LEGS[f]], true)]);
    draw(0);
  }, []);

  function draw(t: number) {
    const c = ref.current?.getContext("2d"); if (!c || !sprites.current.length) return;
    c.imageSmoothingEnabled = false;
    const px = (col: string, x: number, y: number, w = 1, h = 1) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); };

    // sky bands with a 2px dither between them
    const bands = ["#0a0e1c", "#0f1629", "#151f3a", "#1c2a4b"];
    bands.forEach((col, i) => {
      const y0 = i * 16; px(col, 0, y0, W, 16);
      if (i) for (let x = 0; x < W; x += 2) px(bands[i - 1], x + ((y0 / 2) % 2), y0, 1, 1);
    });
    // stars
    for (let i = 0; i < 46; i++) {
      const sx = hash(i) * W, sy = hash(i + 99) * 44, tw = Math.sin(t / 600 + i * 1.7) > 0.7;
      px(tw ? "#ffffff" : "#6b7799", sx, sy);
    }
    // moon + glow
    const g = c.createRadialGradient(162, 20, 6, 162, 20, 36); g.addColorStop(0, "rgba(243,233,198,.22)"); g.addColorStop(1, "rgba(243,233,198,0)");
    c.fillStyle = g; c.fillRect(120, 0, 80, 60);
    c.fillStyle = "#f3e9c6"; c.beginPath(); c.arc(162, 20, 9, 0, Math.PI * 2); c.fill();
    px("#d8cda5", 158, 16, 3, 2); px("#d8cda5", 165, 22, 2, 2); px("#d8cda5", 160, 24, 2, 1);
    // mountains
    for (let x = 0; x < W; x++) {
      const far = 44 + Math.sin(x / 17) * 6 + Math.sin(x / 7 + 2) * 2;
      px("#1a2440", x, far, 1, H - far);
      const near = 54 + Math.sin(x / 11 + 4) * 4 + Math.sin(x / 5) * 1.5;
      px("#141b30", x, near, 1, H - near);
    }
    // houses with curved eaves
    const houses = [[6, 30, 22], [40, 26, 18], [70, 34, 26], [118, 28, 20], [150, 40, 24]];
    houses.forEach(([hx, hw, hh], i) => {
      const top = GROUND - hh;
      px("#241f2e", hx, top, hw, hh);
      // roof: wider than the walls, upturned corners
      px("#3a2d44", hx - 3, top - 4, hw + 6, 4); px("#4b3a57", hx - 3, top - 4, hw + 6, 1);
      px("#3a2d44", hx - 5, top - 5, 2, 2); px("#3a2d44", hx + hw + 3, top - 5, 2, 2);
      px("#2e2438", hx + 2, top - 8, hw - 4, 4);
      // paper windows (flicker)
      for (let wx = hx + 4; wx < hx + hw - 5; wx += 8) {
        const lit = Math.sin(t / 900 + wx * 0.7 + i) > -0.6;
        px(lit ? "#f3b84b" : "#6d5a3a", wx, top + 5, 5, 6); px("#241f2e", wx + 2, top + 5, 1, 6); px("#241f2e", wx, top + 8, 5, 1);
      }
    });
    // ground
    px("#16141d", 0, GROUND, W, H - GROUND); px("#221f2b", 0, GROUND, W, 1);
    for (let x = 0; x < W; x += 9) px("#1d1a26", x + (x % 2), GROUND + 6, 4, 1);

    // market stall (player shops!)
    const sx = 96, sy = GROUND - 18;
    px("#3b2a20", sx, sy + 8, 24, 10); px("#5a4030", sx, sy + 8, 24, 2);
    for (let i = 0; i < 6; i++) px(i % 2 ? "#f4efe2" : "#e0484f", sx - 2 + i * 4.67, sy, 5, 5);
    px("#2a1d16", sx, sy + 5, 1, 13); px("#2a1d16", sx + 23, sy + 5, 1, 13);
    px("#8be28c", sx + 4, sy + 6, 3, 2); px("#8fc3ff", sx + 10, sy + 6, 2, 2); px("#f3b84b", sx + 16, sy + 5, 3, 3);
    // lanterns with flicker glow
    [[sx - 6, sy + 1], [sx + 28, sy + 1], [64, GROUND - 26]].forEach(([lx, ly], i) => {
      const f = 0.85 + 0.15 * Math.sin(t / 140 + i * 2) * Math.sin(t / 53 + i);
      const lg = c.createRadialGradient(lx + 2, ly + 3, 1, lx + 2, ly + 3, 18 * f);
      lg.addColorStop(0, "rgba(255,120,90,.35)"); lg.addColorStop(1, "rgba(255,120,90,0)");
      c.fillStyle = lg; c.fillRect(lx - 20, ly - 18, 44, 44);
      px("#07080d", lx + 1, ly - 2, 2, 2); px("#e0484f", lx, ly, 5, 6); px("#ff8f7a", lx + 1, ly + 1, 1, 4); px("#07080d", lx, ly + 2, 5, 1);
    });

    // ninja
    const st = state.current, fr = Math.floor(t / 140) % 2;
    let ny = GROUND - 16;
    if (st.jump >= 0) ny -= Math.sin(st.jump * Math.PI) * 14;
    c.fillStyle = "rgba(0,0,0,.35)"; c.fillRect(Math.round(st.x) + 4, GROUND - 1, 8, 2);
    c.drawImage(sprites.current[st.jump >= 0 ? 1 : fr][st.dir > 0 ? 0 : 1], Math.round(st.x), Math.round(ny));

    // petals
    for (const p of st.petals) px(p.s > 0.7 ? "#ffb3c4" : "#e88aa2", p.x, p.y, p.s > 0.8 ? 2 : 1, 1);
    // vignette
    const v = c.createRadialGradient(W / 2, H / 2, 40, W / 2, H / 2, 130); v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,.45)");
    c.fillStyle = v; c.fillRect(0, 0, W, H);
  }

  useLoop(inView && !reduced, (t, dt) => {
    const st = state.current;
    st.x += st.dir * 22 * dt;
    if (st.x > W - 20) st.dir = -1; if (st.x < 4) st.dir = 1;
    if (st.jump < 0 && Math.random() < dt * 0.25) st.jump = 0;
    if (st.jump >= 0) { st.jump += dt * 1.6; if (st.jump >= 1) st.jump = -1; }
    for (const p of st.petals) { p.x -= dt * 9 * p.s; p.y += dt * 7 * p.s; p.x += Math.sin(t / 500 + p.y) * 0.05; if (p.y > H || p.x < 0) { p.y = -2; p.x = Math.random() * W + 30; } }
    draw(t);
  });

  return (
    <div ref={wrap} style={{ background: "#0a0e1c" }}>
      <canvas ref={ref} width={W} height={H} role="img"
        aria-label="Pixel-art night scene: a ninja patrols a lantern-lit market street under the moon while petals fall."
        style={{ width: "100%", aspectRatio: `${W} / ${H}`, imageRendering: "pixelated" }} />
    </div>
  );
}
