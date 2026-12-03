"use client";
// The perk tree, rebuilt from Your Ninja Chapter (Jutsu/PerkTreeCanvas.js + AttemptBuyPerk()).
// Nodes are perks, lines are requirements, and every purchase goes through the same gate as the game.
import { useState } from "react";
import { PERKS, START_TREE, buy, gate, perkById, perkCost, type Perk, type RankName, type TreeState } from "@/content/ninja-game";
import s from "./Ninja.module.css";

const GLYPH: Record<string, string> = { cc1: "気", cc2: "気", cc3: "気", katon: "火", fuuton: "風", raiton: "雷", suiton: "水", doton: "土", gale: "嵐", study: "学", body1: "体", gates: "門" };
const COLS = 5, ROWS = 5;
const pos = (p: Perk) => ({ left: `${((p.x - 0.5) / COLS) * 100}%`, top: `${((p.y - 0.5) / ROWS) * 100}%` });

export default function PerkTree({ rank }: { rank: RankName }) {
  const [history, setHistory] = useState<TreeState[]>([]);
  const [tree, setTree] = useState<TreeState>(START_TREE);
  const [sel, setSel] = useState("katon");
  const state: TreeState = { ...tree, rank }; // the rank comes from the Shinobi card
  const p = perkById(sel), g = gate(state, p), cost = perkCost(state, p);

  const doBuy = () => { const next = buy(state, p); if (next !== state) { setHistory((h) => [...h, tree]); setTree({ ...next }); } };
  const undo = () => { if (!history.length) return; setTree(history[history.length - 1]); setHistory(history.slice(0, -1)); };
  const reset = () => { setHistory([]); setTree(START_TREE); };

  // edges: one line from each perk a requirement names (an OR group draws one line per alternative, dashed)
  const edges = PERKS.flatMap((q) => (q.requires ?? []).flatMap((group) => group.map((from) => ({ from: perkById(from), to: q, or: group.length > 1 }))));
  const edgeStyle = (a: Perk, b: Perk) => {
    const sa = gate(state, a).status, sb = gate(state, b).status;
    return sa === "owned" && sb === "owned" ? "both" : sa === "owned" ? "from" : "off";
  };

  return (
    <div className={s.treeLayout}>
      <div className={s.treeMap}>
        <div className={s.treeInner}>
        <svg className={s.treeSvg} viewBox={`0 0 ${COLS} ${ROWS}`} preserveAspectRatio="none" aria-hidden>
          {edges.map((e, i) => (
            <line key={i} x1={e.from.x - 0.5} y1={e.from.y - 0.5} x2={e.to.x - 0.5} y2={e.to.y - 0.5}
              className={s.edge} data-s={edgeStyle(e.from, e.to)} strokeDasharray={e.or ? "0.06 0.05" : undefined} vectorEffect="non-scaling-stroke" />
          ))}
        </svg>
        {PERKS.map((q) => {
          const st = gate(state, q);
          return (
            <button key={q.id} className={s.node} style={pos(q)} data-s={st.status} aria-pressed={q.id === sel} onClick={() => setSel(q.id)}
              aria-label={`${q.name}: ${st.status}`}>
              <span className={s.glyph} aria-hidden>{GLYPH[q.id]}</span>
              <span className={s.nodeName}>{q.name}</span>
            </button>
          );
        })}
        </div>
      </div>

      <aside className={s.perkPanel} aria-live="polite">
        <div className={s.meters}>
          <div><span className={s.small}>Progress points</span><b data-testid="pp">{state.pp}</b></div>
          <div><span className={s.small}>Core slots</span><b>{state.core}</b></div>
          <div><span className={s.small}>Rank</span><b>{rank}</b></div>
        </div>
        <h4 className={s.perkName}>{p.name} <span className={s.status} data-s={g.status}>{g.status}</span></h4>
        <p className={s.perkText}>{p.text}</p>
        <dl className={s.costs}>
          <div><dt>Listed price</dt><dd>{cost.base} PP{p.core ? " + 1 core slot" : ""}</dd></div>
          {cost.discount > 0 && <div><dt>Efficient Study</dt><dd>−{cost.discount}</dd></div>}
          {cost.multiplier > 1 && <div><dt>Elemental training owned</dt><dd>×{cost.multiplier}</dd></div>}
          <div className={s.total}><dt>You pay</dt><dd data-testid="cost">{cost.total} PP</dd></div>
        </dl>
        {g.status !== "owned" && g.reason && <p className={s.reason} data-ok={g.ok}>{g.reason}</p>}
        <div className={s.buyRow}>
          <button className="btn btn--primary" onClick={doBuy} disabled={!g.ok}>Buy for {cost.total} PP</button>
          <button className="btn" onClick={undo} disabled={!history.length}>Undo</button>
          <button className="btn" onClick={reset} disabled={!history.length}>Reset</button>
        </div>
        <p className={s.small}>Sample perks; the rules are the game’s. Each elemental training doubles the price of the next, Inner Gates and the elements shut each other out, and tier II retires tier I.</p>
      </aside>
    </div>
  );
}
