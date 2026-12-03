"use client";
// Spend stats, earn a grade, unlock card effects, and see the result on Your Ninja Chapter's real Shinobi card
// (the game's UI/CharacterCard.js, unchanged). The caps, grades and unlock tiers are the game's.
import { useState } from "react";
import {
  BASE_STATS, CARD_FRAMES, CARD_FX, CARD_LAYOUTS, FRAME_FX, RANKS, STATS, TIER_GRADE, VILLAGES, canRaise, frameFxAllowed, fxAllowed,
  perStatCap, rankGrade, statCap, statGrade, totalSpent,
  type FrameFxKey, type FxKey, type RankName, type Stat, type Stats, type VillageKey,
} from "@/content/ninja-game";
import GameCard from "./GameCard";
import s from "./Ninja.module.css";

const PRESETS: { name: string; rank: RankName; bonus: number; stats: Stats; fx: FxKey; frameFx: FrameFxKey }[] = [
  { name: "Fresh Genin", rank: "Genin", bonus: 0, stats: { ...BASE_STATS }, fx: "none", frameFx: "none" },
  { name: "Chunin", rank: "Chunin", bonus: 0, stats: { strength: 30, agility: 28, endurance: 22, control: 25, speed: 26, stamina: 18 }, fx: "none", frameFx: "none" },
  { name: "Jounin", rank: "Jounin", bonus: 0, stats: { strength: 40, agility: 38, endurance: 30, control: 32, speed: 34, stamina: 20 }, fx: "glint", frameFx: "seals" },
  { name: "Sannin", rank: "Sannin", bonus: 0, stats: { strength: 48, agility: 45, endurance: 38, control: 40, speed: 42, stamina: 26 }, fx: "village", frameFx: "shimmer" },
  { name: "S-rank", rank: "Sannin", bonus: 6, stats: { strength: 50, agility: 46, endurance: 40, control: 41, speed: 42, stamina: 26 }, fx: "holo", frameFx: "burn" },
];
const LABEL: Record<Stat, string> = { strength: "Strength", agility: "Agility", endurance: "Endurance", control: "Control", speed: "Speed", stamina: "Stamina" };
const VILLAGE_NAME: Record<VillageKey, string> = { konoha: "Konohagakure", suna: "Sunagakure", kiri: "Kirigakure", missing: "Missing-nin" };
const URLS = { PORTRAIT_URL: "img/portrait.png", VILLAGE_URL: "", CLAN_URL: "", KANJI_URL: "" };

export default function ShinobiCard({ rank, setRank }: { rank: RankName; setRank: (r: RankName) => void }) {
  const start = PRESETS[4];
  const [stats, setStats] = useState<Stats>(start.stats);
  const [bonus, setBonus] = useState(start.bonus);
  const [village, setVillage] = useState<VillageKey>("kiri");
  const [fxPick, setFx] = useState<FxKey>(start.fx);
  const [frameFxPick, setFrameFx] = useState<FrameFxKey>(start.frameFx);
  const [layout, setLayout] = useState("minimal");
  const [frame, setFrame] = useState("seal");

  const cap = statCap(rank, bonus), spent = totalSpent(stats), grade = rankGrade(spent), oneCap = perStatCap(cap);
  // the game checks every effect again against the CURRENT grade (card_effect_allowed)
  const fx: FxKey = fxAllowed(fxPick, grade) ? fxPick : "none";
  const frameFx: FrameFxKey = frameFxAllowed(frameFxPick, grade) ? frameFxPick : "none";
  const v = VILLAGES.find((x) => x.key === village)!;

  // the same shape as get_character_card_payload() in UI/CharacterCard.dm
  const data = {
    name: "Gustavo", clan: "None", village: VILLAGE_NAME[village], age: "", classname: rank, grade,
    moniker: "The Bug Hunter", techniques: 4 + Math.round(spent / 10),
    missions: { S: 1, A: 4, B: 9, C: 15, D: 22 },
    stats: [["Strength", stats.strength], ["Endurance", stats.endurance], ["Agility", stats.agility], ["Speed", stats.speed], ["Stamina", stats.stamina], ["Control", stats.control]],
    statCap: cap,
    style: {
      layout, frame, ground: "", accent: "", dark: 1, texture: "none", stats: "radar", crop: "bust", psize: "m",
      show: { clan: 1, village: 1, age: 0, class: 1, rank: 1, moniker: 1, techniques: 1, missions: 1 },
      emblem: "none", mark: "none", fx: fx === "village" ? v.fx : fx, fxFrame: frameFx,
    },
  };

  const bump = (k: Stat, d: 1 | -1) => setStats((st) => {
    if (d > 0 && !canRaise(st, k, cap)) return st;
    if (d < 0 && st[k] <= BASE_STATS[k]) return st;
    return { ...st, [k]: st[k] + d };
  });
  const applyPreset = (p: (typeof PRESETS)[number]) => { setStats(p.stats); setBonus(p.bonus); setRank(p.rank); setFx(p.fx); setFrameFx(p.frameFx); };
  const fxName = CARD_FX.find((f) => f.key === fx)!.name;

  return (
    <div className={s.cardLayout}>
      <div className={s.cardStage} role="group" aria-label={`Shinobi card for Gustavo of ${v.name}, ${rank}, grade ${grade}, effect: ${fxName}.`}>
        <GameCard kind="shinobi" data={data} urls={URLS} title={`Shinobi card: grade ${grade}, ${fxName}`} />
        <p className={s.cardNote}>{fx === "holo" || fx === "foil" ? "Move your pointer over the card: it tilts and the sheen follows." : "The game’s own card script, fed live data."}</p>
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

        <div className={s.twoFields}>
          <div className={s.field}>
            <label htmlFor="ninja-rank" className={s.small}>Rank (sets the stat cap)</label>
            <select id="ninja-rank" className={s.select} value={rank} onChange={(e) => setRank(e.target.value as RankName)}>
              {RANKS.map((r) => <option key={r.name} value={r.name}>{r.name} · cap {r.cap}</option>)}
            </select>
          </div>
          <div className={s.field}>
            <label htmlFor="ninja-bonus" className={s.small}>Admin stat-cap reward: +{bonus}</label>
            <input id="ninja-bonus" type="range" min={0} max={30} value={bonus} onChange={(e) => setBonus(+e.target.value)} className={s.range} />
          </div>
        </div>
        <span className={s.small}>Every rank caps at 224 or less, so an S grade (230) needs an admin’s reward. That’s what makes S-rank cards rare.</span>

        <div className={s.twoFields}>
          <div className={s.field}>
            <label htmlFor="ninja-layout" className={s.small}>Layout</label>
            <select id="ninja-layout" className={s.select} value={layout} onChange={(e) => setLayout(e.target.value)}>
              {CARD_LAYOUTS.map(([k, n]) => <option key={k} value={k}>{n}</option>)}
            </select>
          </div>
          <div className={s.field}>
            <label htmlFor="ninja-frame" className={s.small}>Frame</label>
            <select id="ninja-frame" className={s.select} value={frame} onChange={(e) => setFrame(e.target.value)}>
              {CARD_FRAMES.map(([k, n]) => <option key={k} value={k}>{n}</option>)}
            </select>
          </div>
        </div>

        <div className={s.field}>
          <span className={s.small}>Village</span>
          <div className={s.chips} role="group" aria-label="Village">
            {VILLAGES.map((x) => <button key={x.key} className={s.pill} aria-pressed={village === x.key} onClick={() => setVillage(x.key)}>{x.short}</button>)}
          </div>
        </div>

        <div className={s.field}>
          <span className={s.small}>Card effect (unlocked by grade)</span>
          <div className={s.fxGrid} role="group" aria-label="Card effect">
            {CARD_FX.map((f) => {
              const ok = fxAllowed(f.key, grade);
              return (
                <button key={f.key} className={s.fx} aria-pressed={fx === f.key} disabled={!ok} onClick={() => setFx(f.key)} title={ok ? f.name : `Needs grade ${TIER_GRADE[f.tier]}`}>
                  <span>{f.key === "village" ? `${f.name} (${v.fx})` : f.name}</span>
                  {!ok && <small>needs {TIER_GRADE[f.tier]}</small>}
                </button>
              );
            })}
          </div>
        </div>
        <div className={s.field}>
          <span className={s.small}>Frame effect</span>
          <div className={s.fxGrid} role="group" aria-label="Frame effect">
            {FRAME_FX.map((f) => {
              const ok = frameFxAllowed(f.key, grade);
              return (
                <button key={f.key} className={s.fx} aria-pressed={frameFx === f.key} disabled={!ok} onClick={() => setFrameFx(f.key)} title={ok ? f.name : `Needs grade ${TIER_GRADE[f.tier]}`}>
                  <span>{f.name}</span>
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
