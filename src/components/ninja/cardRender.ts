// Draws a Shinobi card on a canvas, after Your Ninja Chapter's UI/CharacterCard.js + UI/CardEffects.js.
// Pure drawing: (ctx, card data, time, pointer) → pixels. Effects are functions of time only, with a
// repeatable random rnd(i, k), so particle i is always in the same place at the same moment.
import { STATS, statGrade, type FxKey, type Stats, VILLAGES, type VillageKey } from "@/content/ninja-game";

export const CARD_W = 290, CARD_H = 378;

export type CardData = {
  name: string; moniker: string; clan: string; village: VillageKey; rank: string;
  grade: string; techniques: number; stats: Stats; fx: FxKey;
};

const rnd = (i: number, k: number) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
const STOCK = "#efe6cf", STOCK_2 = "#e3d6b6", INK = "#1d1712";

let FONT = "monospace";
export const setCardFont = (f: string) => { FONT = f || "monospace"; };

function outlined(c: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, fill: string, align: CanvasTextAlign = "left", stroke = INK) {
  c.font = `${size}px ${FONT}`; c.textAlign = align; c.textBaseline = "alphabetic";
  c.lineJoin = "round"; c.lineWidth = Math.max(2, size / 5); c.strokeStyle = stroke; c.strokeText(s, x, y);
  c.fillStyle = fill; c.fillText(s, x, y);
}
function text(c: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, fill: string, align: CanvasTextAlign = "left") {
  c.font = `${size}px ${FONT}`; c.textAlign = align; c.textBaseline = "alphabetic"; c.fillStyle = fill; c.fillText(s, x, y);
}

// ---------- village effects: drawn under the writing ----------
function leaves(c: CanvasRenderingContext2D, t: number) {
  for (let i = 0; i < 16; i++) {
    const sp = 0.3 + rnd(i, 1) * 0.5, p = ((t / 1000) * sp * 0.12 + rnd(i, 2)) % 1;
    const x = (rnd(i, 3) * CARD_W + Math.sin(t / 900 + i) * 18 + p * 40) % CARD_W, y = p * (CARD_H + 20) - 10;
    c.save(); c.translate(x, y); c.rotate(t / 700 + i); c.globalAlpha = 0.55 * Math.min(1, p * 6, (1 - p) * 6);
    c.fillStyle = i % 3 ? "#5f8f3a" : "#c87a2c";
    c.beginPath(); c.ellipse(0, 0, 5, 2.4, 0, 0, Math.PI * 2); c.fill();
    c.restore();
  }
}
function sand(c: CanvasRenderingContext2D, t: number) {
  for (let i = 0; i < 46; i++) {
    const sp = 0.4 + rnd(i, 1), x = (rnd(i, 2) * CARD_W + (t / 1000) * 60 * sp) % (CARD_W + 30) - 15;
    const y = rnd(i, 3) * CARD_H + Math.sin(t / 600 + i) * 4;
    c.globalAlpha = 0.35 + rnd(i, 4) * 0.35; c.fillStyle = i % 4 ? "#c99a52" : "#8c6428";
    c.fillRect(x, y, 2 + sp * 4, 1.4);
  }
  c.globalAlpha = 1;
}
function mist(c: CanvasRenderingContext2D, t: number) {
  for (let i = 0; i < 7; i++) {
    const x = ((rnd(i, 1) * CARD_W + (t / 1000) * (6 + i * 2)) % (CARD_W + 160)) - 80, y = 40 + rnd(i, 2) * (CARD_H - 80);
    const g = c.createRadialGradient(x, y, 4, x, y, 70 + rnd(i, 3) * 40);
    g.addColorStop(0, "rgba(255,255,255,.55)"); g.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = g; c.fillRect(x - 120, y - 120, 240, 240);
  }
}
function stamp(c: CanvasRenderingContext2D, t: number) {
  c.save(); c.translate(CARD_W * 0.62, CARD_H * 0.56); c.rotate(-0.28);
  c.globalAlpha = 0.22 + 0.05 * Math.sin(t / 900);
  c.strokeStyle = "#a31d1d"; c.lineWidth = 4; c.strokeRect(-92, -34, 184, 68);
  c.lineWidth = 1.5; c.strokeRect(-86, -28, 172, 56);
  text(c, "WANTED", 0, -2, 28, "#a31d1d", "center"); text(c, "DEAD OR ALIVE", 0, 20, 12, "#a31d1d", "center");
  // worn spots
  c.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 26; i++) { c.beginPath(); c.arc(rnd(i, 1) * 184 - 92, rnd(i, 2) * 68 - 34, 1 + rnd(i, 3) * 3, 0, Math.PI * 2); c.fill(); }
  c.restore();
}

// ---------- auras: drawn inside the portrait box, behind the figure ----------
function aura(c: CanvasRenderingContext2D, kind: string, t: number, bx: number, by: number, bw: number, bh: number) {
  const cx = bx + bw / 2, base = by + bh - 8, sec = t / 1000;
  c.save(); c.beginPath(); c.rect(bx, by, bw, bh); c.clip(); c.globalCompositeOperation = "source-over";
  if (kind === "aura_fire") {
    for (let i = 0; i < 48; i++) {
      const p = (sec * (0.5 + rnd(i, 1) * 0.6) + rnd(i, 2)) % 1, x = cx + (rnd(i, 3) - 0.5) * 84 * (1 - p * 0.6) + Math.sin(sec * 6 + i) * 3;
      const y = base - p * bh * 0.95, r = (1 - p) * (8 + rnd(i, 4) * 8);
      c.globalAlpha = (1 - p) * 0.8; c.fillStyle = p < 0.35 ? "#ffd166" : p < 0.7 ? "#f77f00" : "#d62828";
      c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
    }
  } else if (kind === "aura_water") {
    for (let ring = 0; ring < 3; ring++) {
      c.strokeStyle = ring === 1 ? "#9bd4ff" : "#3a86c8"; c.lineWidth = 3 - ring * 0.6; c.globalAlpha = 0.7;
      c.beginPath();
      for (let a = 0; a <= Math.PI * 2 + 0.01; a += 0.12) {
        const r = 34 + ring * 9 + Math.sin(a * 5 + sec * (2 + ring)) * 3, x = cx + Math.cos(a + sec * (0.6 + ring * 0.3)) * r, y = by + bh * 0.55 + Math.sin(a + sec * (0.6 + ring * 0.3)) * r * 0.55;
        if (a === 0) c.moveTo(x, y); else c.lineTo(x, y);
      }
      c.stroke();
    }
    for (let i = 0; i < 12; i++) { const a = sec * 1.4 + i * 0.52; c.globalAlpha = 0.85; c.fillStyle = "#cdeaff"; c.beginPath(); c.arc(cx + Math.cos(a) * 46, by + bh * 0.55 + Math.sin(a) * 25, 2, 0, Math.PI * 2); c.fill(); }
  } else if (kind === "aura_wind") {
    for (let i = 0; i < 9; i++) {
      const p = (sec * (0.35 + rnd(i, 1) * 0.4) + rnd(i, 2)) % 1, y = by + 14 + rnd(i, 3) * (bh - 24), x = bx - 30 + p * (bw + 60);
      c.globalAlpha = Math.sin(p * Math.PI) * 0.8; c.strokeStyle = i % 2 ? "#d9f2e6" : "#8fd0b0"; c.lineWidth = 2;
      c.beginPath(); c.moveTo(x - 30, y); c.quadraticCurveTo(x - 10, y - 8 * Math.sin(sec * 3 + i), x + 12, y - 2); c.stroke();
    }
  } else if (kind === "aura_earth") {
    for (let i = 0; i < 14; i++) {
      const p = (sec * (0.15 + rnd(i, 1) * 0.15) + rnd(i, 2)) % 1, a = rnd(i, 3) * Math.PI * 2 + sec * 0.6;
      const x = cx + Math.cos(a) * (28 + rnd(i, 4) * 26), y = base - p * bh * 0.8, s = 3 + rnd(i, 5) * 5;
      c.globalAlpha = Math.sin(p * Math.PI) * 0.95; c.fillStyle = i % 3 ? "#8a6a43" : "#5c4630";
      c.save(); c.translate(x, y); c.rotate(sec + i); c.fillRect(-s / 2, -s / 2, s, s * 0.8); c.restore();
    }
    c.globalAlpha = 0.35; c.fillStyle = "#a07f55"; c.fillRect(bx, base - 4, bw, 12);
  } else if (kind === "aura_lightning") {
    const g = c.createRadialGradient(cx, by + bh * 0.55, 6, cx, by + bh * 0.55, 70);
    g.addColorStop(0, "rgba(150,200,255,.45)"); g.addColorStop(1, "rgba(150,200,255,0)");
    c.globalAlpha = 0.6 + 0.4 * Math.abs(Math.sin(sec * 9)); c.fillStyle = g; c.fillRect(bx, by, bw, bh);
    const flash = Math.floor(sec * 7);
    for (let b = 0; b < 3; b++) {
      if (rnd(flash, b) < 0.45) continue;
      c.globalAlpha = 0.95; c.strokeStyle = b ? "#bfe1ff" : "#ffffff"; c.lineWidth = b ? 1.2 : 2;
      let x = bx + 10 + rnd(flash, b + 7) * (bw - 20), y = by + 2;
      c.beginPath(); c.moveTo(x, y);
      while (y < base) { x += (rnd(flash, y + b) - 0.5) * 18; y += 8 + rnd(y, b) * 8; c.lineTo(x, y); }
      c.stroke();
    }
  }
  c.restore();
}

// ---------- overlays: drawn over everything ----------
function glint(c: CanvasRenderingContext2D, t: number) {
  const cyc = (t % 3600) / 3600; if (cyc > 0.45) return;
  const p = cyc / 0.45, x = -120 + p * (CARD_W + 240);
  c.save(); c.globalCompositeOperation = "screen";
  const g = c.createLinearGradient(x - 50, 0, x + 50, 0);
  g.addColorStop(0, "rgba(200,230,255,0)"); g.addColorStop(0.5, "rgba(220,240,255,.55)"); g.addColorStop(1, "rgba(200,230,255,0)");
  c.translate(x, CARD_H / 2); c.rotate(-0.5); c.translate(-x, -CARD_H / 2);
  c.fillStyle = g; c.fillRect(x - 60, -CARD_H, 120, CARD_H * 3); c.restore();
}
function foil(c: CanvasRenderingContext2D, t: number, px: number, py: number) {
  c.save(); c.globalCompositeOperation = "overlay"; c.globalAlpha = 0.55;
  const o = px * 0.6 + ((t / 5000) % 1) * 0.4;
  const g = c.createLinearGradient(0, 0, CARD_W, CARD_H);
  [0, 0.2, 0.4, 0.6, 0.8, 1].forEach((s, i) => g.addColorStop(s, ["#8a8f99", "#f4f6fb", "#a7adb8", "#ffffff", "#7b818c", "#e9edf4"][(i + Math.floor(o * 6)) % 6]));
  c.fillStyle = g; c.fillRect(0, 0, CARD_W, CARD_H);
  c.globalCompositeOperation = "screen"; c.globalAlpha = 0.35;
  const h = c.createRadialGradient(px * CARD_W, py * CARD_H, 4, px * CARD_W, py * CARD_H, 140);
  h.addColorStop(0, "rgba(255,255,255,.9)"); h.addColorStop(1, "rgba(255,255,255,0)");
  c.fillStyle = h; c.fillRect(0, 0, CARD_W, CARD_H); c.restore();
}
function holo(c: CanvasRenderingContext2D, t: number, px: number, py: number) {
  c.save(); c.globalCompositeOperation = "color-dodge"; c.globalAlpha = 0.42;
  const ang = Math.atan2(py - 0.5, px - 0.5), d = 260;
  const g = c.createLinearGradient(CARD_W / 2 - Math.cos(ang) * d, CARD_H / 2 - Math.sin(ang) * d, CARD_W / 2 + Math.cos(ang) * d, CARD_H / 2 + Math.sin(ang) * d);
  const shift = (px + py) * 0.5 + (t / 8000) % 1;
  ["#ff4d6d", "#ffd166", "#63f2c0", "#63a7f9", "#c576f6", "#ff4d6d"].forEach((col, i) => g.addColorStop(((i / 5) + shift) % 1, col));
  c.fillStyle = g; c.fillRect(0, 0, CARD_W, CARD_H);
  c.globalCompositeOperation = "screen"; c.globalAlpha = 1;
  for (let i = 0; i < 28; i++) { // sparkles that catch the light near the pointer
    const x = rnd(i, 1) * CARD_W, y = rnd(i, 2) * CARD_H, d2 = Math.hypot(x / CARD_W - px, y / CARD_H - py);
    const a = Math.max(0, 1 - d2 * 2.4) * (0.5 + 0.5 * Math.sin(t / 180 + i * 2));
    if (a < 0.05) continue;
    c.globalAlpha = a; c.fillStyle = "#ffffff"; const s = 1 + rnd(i, 3) * 2;
    c.fillRect(x - s * 2, y - 0.5, s * 4, 1); c.fillRect(x - 0.5, y - s * 2, 1, s * 4);
  }
  c.restore();
}

// ---------- the radar of six stats ----------
function radar(c: CanvasRenderingContext2D, s: Stats, cx: number, cy: number, r: number, ink: string, tint: string) {
  const labels = ["STR", "AGI", "END", "CON", "SPD", "STA"], n = STATS.length;
  const pt = (i: number, f: number) => [cx + Math.sin((i / n) * Math.PI * 2) * r * f, cy - Math.cos((i / n) * Math.PI * 2) * r * f];
  c.strokeStyle = "rgba(29,23,18,.25)"; c.lineWidth = 1;
  for (const f of [0.33, 0.66, 1]) { c.beginPath(); for (let i = 0; i <= n; i++) { const [x, y] = pt(i % n, f); if (i) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke(); }
  for (let i = 0; i < n; i++) { const [x, y] = pt(i, 1); c.beginPath(); c.moveTo(cx, cy); c.lineTo(x, y); c.stroke(); }
  c.beginPath();
  STATS.forEach((k, i) => { const [x, y] = pt(i, Math.min(1, s[k] / 80)); if (i) c.lineTo(x, y); else c.moveTo(x, y); });
  c.closePath(); c.globalAlpha = 0.45; c.fillStyle = tint; c.fill(); c.globalAlpha = 1; c.strokeStyle = ink; c.lineWidth = 2; c.stroke();
  STATS.forEach((k, i) => {
    const [x, y] = pt(i, 1.27);
    text(c, labels[i], x, y - 1, 9, "rgba(29,23,18,.7)", "center");
    text(c, statGrade(s[k]), x, y + 10, 11, ink, "center");
  });
}

const GRADE_COLOURS: Record<string, [string, string]> = { S: ["#ffe27a", "#b8860b"], A: ["#f2f4f8", "#8a94a6"], B: ["#e8b98a", "#8a5a2b"], C: ["#d9d2c0", "#6d6455"] };

/** Draw one frame. px, py: pointer position over the card, 0..1. */
export function drawCard(c: CanvasRenderingContext2D, d: CardData, t: number, px = 0.5, py = 0.4, sprite?: HTMLCanvasElement) {
  const v = VILLAGES.find((x) => x.key === d.village)!;
  c.clearRect(0, 0, CARD_W, CARD_H);
  // stock + paper grain
  c.fillStyle = STOCK; c.fillRect(0, 0, CARD_W, CARD_H);
  for (let i = 0; i < 260; i++) { c.fillStyle = i % 2 ? "rgba(120,96,60,.07)" : "rgba(255,255,255,.18)"; c.fillRect(rnd(i, 9) * CARD_W, rnd(i, 8) * CARD_H, 1, 1); }
  // the big faint kanji
  c.save(); c.globalAlpha = 0.08; c.fillStyle = v.ink; c.font = `220px serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(v.kanji, CARD_W * 0.6, CARD_H * 0.6); c.restore();
  // under-effects
  if (d.fx === "village") ({ leaves, sand, mist, stamp } as Record<string, (c: CanvasRenderingContext2D, t: number) => void>)[v.fx](c, t);

  // header band
  c.fillStyle = v.ink; c.fillRect(0, 0, CARD_W, 62);
  c.fillStyle = "rgba(255,255,255,.08)"; c.fillRect(0, 58, CARD_W, 4);
  outlined(c, d.name, 14, 32, 22, "#fbf4e2");
  text(c, `“${d.moniker}”`, 15, 50, 11, "rgba(251,244,226,.85)");

  // grade seal
  const gl = d.grade.charAt(0), [g1, g2] = GRADE_COLOURS[gl] ?? ["#cfc6b3", "#5a5245"];
  const sg = c.createRadialGradient(CARD_W - 34, 26, 2, CARD_W - 34, 31, 24); sg.addColorStop(0, g1); sg.addColorStop(1, g2);
  c.fillStyle = sg; c.beginPath(); c.arc(CARD_W - 34, 31, 22, 0, Math.PI * 2); c.fill();
  c.strokeStyle = INK; c.lineWidth = 2; c.stroke();
  outlined(c, d.grade, CARD_W - 34, 39, d.grade.length > 1 ? 18 : 22, "#fffaf0", "center");

  // portrait box
  const bx = 14, by = 74, bw = 112, bh = 128;
  if (d.fx.startsWith("aura_")) { // an aura card shoots the portrait at night so the aura reads
    const bg = c.createLinearGradient(0, by, 0, by + bh); bg.addColorStop(0, "#2b2a3a"); bg.addColorStop(1, "#121019");
    c.fillStyle = bg; c.fillRect(bx, by, bw, bh); aura(c, d.fx, t, bx, by, bw, bh);
  } else { c.fillStyle = STOCK_2; c.fillRect(bx, by, bw, bh); }
  if (sprite) { c.imageSmoothingEnabled = false; c.drawImage(sprite, bx + (bw - 96) / 2, by + bh - 98, 96, 96); }
  c.strokeStyle = INK; c.lineWidth = 2; c.strokeRect(bx, by, bw, bh);

  // info rows
  const rows: [string, string][] = [["Clan", d.clan], ["Village", v.short], ["Class", d.rank], ["Grade", d.grade], ["Techniques", String(d.techniques)]];
  rows.forEach(([k, val], i) => {
    const y = by + 14 + i * 24;
    text(c, k, 136, y, 9, "rgba(29,23,18,.6)");
    text(c, val, 136, y + 12, 12, INK);
    c.fillStyle = "rgba(29,23,18,.14)"; c.fillRect(136, y + 16, CARD_W - 150, 1);
  });

  radar(c, d.stats, CARD_W / 2, 276, 48, v.ink, v.tint);
  text(c, "SHINOBI CARD · YOUR NINJA CHAPTER", CARD_W / 2, CARD_H - 10, 8, "rgba(29,23,18,.55)", "center");

  // frame
  c.strokeStyle = v.ink; c.lineWidth = 4; c.strokeRect(2, 2, CARD_W - 4, CARD_H - 4);
  c.strokeStyle = "rgba(29,23,18,.35)"; c.lineWidth = 1; c.strokeRect(7.5, 66.5, CARD_W - 15, CARD_H - 74);

  // over-effects
  if (d.fx === "glint") glint(c, t);
  if (d.fx === "foil") foil(c, t, px, py);
  if (d.fx === "holo") holo(c, t, px, py);
}
