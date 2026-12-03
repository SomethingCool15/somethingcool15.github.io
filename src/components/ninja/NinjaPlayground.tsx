"use client";
// Two features of Your Ninja Chapter, playable in the page. The rank is shared: promote your shinobi
// on the card and the rank-gated perks open in the tree.
import { useRef, useState } from "react";
import type { RankName } from "@/content/ninja-game";
import ShinobiCard from "./ShinobiCard";
import PerkTree from "./PerkTree";
import s from "./Ninja.module.css";

const TABS = [
  { id: "card", label: "Shinobi card", hint: "Spend stats, earn a grade, unlock card effects" },
  { id: "tree", label: "Perk tree", hint: "Buy perks through the game’s purchase rules" },
] as const;

export default function NinjaPlayground() {
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("card");
  const [rank, setRank] = useState<RankName>("Sannin");
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  const onKey = (e: React.KeyboardEvent, i: number) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const j = (i + (e.key === "ArrowRight" ? 1 : TABS.length - 1)) % TABS.length;
    setTab(TABS[j].id); refs.current[j]?.focus();
  };

  return (
    <div className={s.playground}>
      <div className={s.playHead}>
        <h3>Play with it</h3>
        <p>Two systems from the game, rebuilt for the browser from its source and docs. Same formulas, same unlock rules.</p>
      </div>
      <div className={s.tabs} role="tablist" aria-label="Your Ninja Chapter features">
        {TABS.map((t, i) => (
          <button key={t.id} ref={(el) => { refs.current[i] = el; }} role="tab" id={`tab-${t.id}`} aria-controls={`panel-${t.id}`}
            aria-selected={tab === t.id} tabIndex={tab === t.id ? 0 : -1} className={s.tab} onClick={() => setTab(t.id)} onKeyDown={(e) => onKey(e, i)}>
            <b>{t.label}</b><small>{t.hint}</small>
          </button>
        ))}
      </div>
      <div role="tabpanel" id="panel-card" aria-labelledby="tab-card" hidden={tab !== "card"} className={s.panel}>
        <ShinobiCard rank={rank} setRank={setRank} />
      </div>
      <div role="tabpanel" id="panel-tree" aria-labelledby="tab-tree" hidden={tab !== "tree"} className={s.panel}>
        <PerkTree rank={rank} />
      </div>
    </div>
  );
}
