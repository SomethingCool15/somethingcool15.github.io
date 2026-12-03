"use client";
// The Shinobi card, rebuilt from Your Ninja Chapter: spend stat points, watch the grade change,
// and unlock the card effects that grade earns (B: sheen, A: foil and village effects, S: holo and auras).
import { useEffect, useRef, useState } from "react";
import {
  BASE_STATS, CARD_FX, RANKS, STATS, TIER_GRADE, VILLAGES, canRaise, fxAllowed, perStatCap, rankGrade, statCap, statGrade, totalSpent,
  type FxKey, type RankName, type Stat, type Stats, type VillageKey,
} from "@/content/ninja-game";
import { cssVar, useInView, useLoop, useReducedMotion } from "@/lib/hooks";
import { ninjaSprite } from "@/lib/pixel";
import { CARD_H, CARD_W, drawCard, setCardFont, type CardData } from "./cardRender";
import s from "./Ninja.module.css";

const PRESETS: { name: string; rank: RankName; bonus: number; stats: Stats; fx: FxKey }[] = [
  { name: "Fresh Genin", rank: "Genin", bonus: 0, stats: { ...BASE_STATS }, fx: "none" },
  { name: "Chunin", rank: "Chunin", bonus: 0, stats: { strength: 30, agility: 28, endurance: 22, control: 25, speed: 26, stamina: 18 }, fx: "none" },
  { name: "Jounin", rank: "Jounin", bonus: 0, stats: { strength: 40, agility: 38, endurance: 30, control: 32, speed: 34, stamina: 20 }, fx: "glint" },
  { name: "Sannin", rank: "Sannin", bonus: 0, stats: { strength: 48, agility: 45, endurance: 38, control: 40, speed: 42, stamina: 26 }, fx: "village" },
  { name: "S-rank", rank: "Sannin", bonus: 6, stats: { strength: 50, agility: 46, endurance: 40, control: 41, speed: 42, stamina: 26 }, fx: "holo" },
];
const LABEL: Record<Stat, string> = { strength: "Strength", agility: "Agility", endurance: "Endurance", control: "Control", speed: "Speed", stamina: "Stamina" };
const ANIMATED = (fx: FxKey) => fx !== "none";
const TILTS = (fx: FxKey) => fx === "holo" || fx === "foil";

export default function ShinobiCard({ rank, setRank }: { rank: RankName; setRank: (r: RankName) => void }) {
  const start = PRESETS[4];
  const [stats, setStats] = useState<Stats>(start.stats);
  const [bonus, setBonus] = useState(start.bonus);
  const [village, setVillage] = useState<VillageKey>("konoha");
  const [fxPick, setFx] = useState<FxKey>(start.fx);

  const cap = statCap(rank, bonus), spent = totalSpent(stats), grade = rankGrade(spent), oneCap = perStatCap(cap);
  const fx: FxKey = fxAllowed(fxPick, grade) ? fxPick : "none"; // the game re-checks against the CURRENT grade
  const data: CardData = {
    name: "Gustavo", moniker: "The Bug Hunter", clan: "Tomazelli", village, rank, grade,
    techniques: 4 + Math.round(spent / 10), stats, fx,
  };

  // ---- canvas ----
  const canvas = useRef<HTMLCanvasElement>(null);
  const tiltBox = useRef<HTMLDivElement>(null);
  const sprite = useRef<HTMLCanvasElement | null>(null);
  const pointer = useRef({ x: 0.5, y: 0.4 });
  const dataRef = useRef(data);
  const [wrap, inView] = useInView<HTMLDivElement>("80px");
  const reduced = useReducedMotion();
  const [fontReady, setFontReady] = useState(false);

  const paint = (t: number) => {
    const c = canvas.current?.getContext("2d"); if (!c) return;
    drawCard(c, dataRef.current, t, pointer.current.x, pointer.current.y, sprite.current ?? undefined);
  };

  useEffect(() => {
    const cv = canvas.current!; const dpr = Math.min(devicePixelRatio || 1, 2);
    cv.width = CARD_W * dpr; cv.height = CARD_H * dpr; cv.getContext("2d")!.setTransform(dpr, 0, 0, dpr, 0, 0);
    sprite.current = ninjaSprite(0);
    const family = cssVar("--font-pixel") || "monospace";
    document.fonts.load(`12px ${family}`).catch(() => {}).finally(() => { setCardFont(family); setFontReady(true); });
  }, []);

  // redraw when the data changes (and once, still, under reduced motion)
  useEffect(() => {
    dataRef.current = data;
    if (!fontReady) return; // the first paint waits for the pixel font, like the game's cards
    const id = requestAnimationFrame((t) => paint(reduced ? 1700 : t));
    return () => cancelAnimationFrame(id);
  });
  useLoop(inView && !reduced && ANIMATED(fx), (t) => paint(t));

  const onMove = (e: React.PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    pointer.current = { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height };
    if (tiltBox.current && TILTS(fx) && !reduced) {
      tiltBox.current.style.transform = `perspective(900px) rotateX(${(0.5 - pointer.current.y) * 16}deg) rotateY(${(pointer.current.x - 0.5) * 16}deg)`;
    }
  };
  const onLeave = () => { pointer.current = { x: 0.5, y: 0.4 }; if (tiltBox.current) tiltBox.current.style.transform = ""; };

  // ---- controls ----
  const bump = (k: Stat, d: 1 | -1) => setStats((st) => {
    if (d > 0 && !canRaise(st, k, cap)) return st;
    if (d < 0 && st[k] <= BASE_STATS[k]) return st;
    return { ...st, [k]: st[k] + d };
  });
  const applyPreset = (p: (typeof PRESETS)[number]) => { setStats(p.stats); setBonus(p.bonus); setRank(p.rank); setFx(p.fx); };
  const vName = VILLAGES.find((v) => v.key === village)!.name;

  return (
    <div className={s.cardLayout} ref={wrap}>
      <div className={s.cardStage}>
        <div className={s.tilt} ref={tiltBox} onPointerMove={onMove} onPointerLeave={onLeave} data-grade={grade.charAt(0)}>
          <canvas ref={canvas} className={s.cardCanvas} role="img"
            aria-label={`Shinobi card for Gustavo of ${vName}, ${rank}, grade ${grade}, effect: ${CARD_FX.find((f) => f.key === fx)!.name}.`} />
        </div>
        <p className={s.cardNote}>{TILTS(fx) ? "Move your pointer over the card: the sheen follows it." : "Rendered live on a canvas, like the game’s card."}</p>
      </div>

      <div className={s.controls}>
        <div className={s.gradeRow}>
          <div><span className={s.small}>Grade</span><b className={s.grade} data-tier={grade.charAt(0)} data-testid="grade">{grade}</b></div>
          <div className={s.capText}>
            <b>{spent}</b> of <b>{cap}</b> points spent<br />
            <span className={s.small}>each stat up to {oneCap} · S needs 230</span>
          </div>
        </div>

        <div className={s.presets} role="group" aria-label="Presets">
          {PRESETS.map((p) => <button key={p.name} className={s.pill} onClick={() => applyPreset(p)}>{p.name}</button>)}
        </div>

        <div className={s.statRows}>
          {STATS.map((k) => (
            <div key={k} className={s.statRow}>
              <span className={s.statName}>{LABEL[k]}</span>
              <button className={s.step} aria-label={`Lower ${LABEL[k]}`} onClick={() => bump(k, -1)} disabled={stats[k] <= BASE_STATS[k]}>−</button>
              <span className={s.statVal} data-testid={`stat-${k}`}>{stats[k]}</span>
              <button className={s.step} aria-label={`Raise ${LABEL[k]}`} onClick={() => bump(k, 1)} disabled={!canRaise(stats, k, cap)}>+</button>
              <span className={s.statBar}><i style={{ width: `${Math.min(100, (stats[k] / 80) * 100)}%` }} /></span>
              <span className={s.statGrade}>{statGrade(stats[k])}</span>
            </div>
          ))}
        </div>

        <div className={s.field}>
          <label htmlFor="ninja-rank" className={s.small}>Rank (sets the stat cap)</label>
          <select id="ninja-rank" className={s.select} value={rank} onChange={(e) => setRank(e.target.value as RankName)}>
            {RANKS.map((r) => <option key={r.name} value={r.name}>{r.name} · cap {r.cap}</option>)}
          </select>
        </div>
        <div className={s.field}>
          <label htmlFor="ninja-bonus" className={s.small}>Admin stat-cap reward: +{bonus}</label>
          <input id="ninja-bonus" type="range" min={0} max={30} value={bonus} onChange={(e) => setBonus(+e.target.value)} className={s.range} />
          <span className={s.small}>Every rank caps at 224 or less, so an S grade (230) needs this reward. That’s what makes S-rank cards rare.</span>
        </div>

        <div className={s.field}>
          <span className={s.small}>Village</span>
          <div className={s.chips} role="group" aria-label="Village">
            {VILLAGES.map((v) => <button key={v.key} className={s.pill} aria-pressed={village === v.key} onClick={() => setVillage(v.key)}>{v.short}</button>)}
          </div>
        </div>

        <div className={s.field}>
          <span className={s.small}>Card effect (unlocked by grade)</span>
          <div className={s.fxGrid} role="group" aria-label="Card effect">
            {CARD_FX.map((f) => {
              const ok = fxAllowed(f.key, grade);
              return (
                <button key={f.key} className={s.fx} aria-pressed={fx === f.key} disabled={!ok} onClick={() => setFx(f.key)}
                  title={ok ? f.name : `Needs grade ${TIER_GRADE[f.tier]}`}>
                  <span>{f.key === "village" ? `${f.name}` : f.name}</span>
                  {!ok && <small>needs {TIER_GRADE[f.tier]}</small>}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
