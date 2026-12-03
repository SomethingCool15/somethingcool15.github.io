// Unit tests for the rules ported from Your Ninja Chapter. Expected values come from the game's docs
// (docs/learning: "Stats and grades", "Ranks", "Perk tree and purchases") and its DM source.
import { test, expect } from "@playwright/test";
import {
  BASE_STATS, PERKS, START_TREE, buy, canRaise, fxAllowed, gate, gradeTier, perStatCap, perkById, perkCost, rankGrade, statCap, statGrade, totalSpent,
  type TreeState,
} from "../src/content/ninja-game";

const buyAll = (s: TreeState, ...ids: string[]) => ids.reduce((st, id) => buy(st, perkById(id)), s);

test.describe("stats and grades", () => {
  test("a new character has spent 0 of its 15 starting points", () => {
    expect(totalSpent(BASE_STATS)).toBe(0);
  });
  test("per-stat cap is round(stat_cap / 4), halves rounding up like DM", () => {
    expect(perStatCap(89)).toBe(22);   // Genin, from the docs: round(22.25) = 22
    expect(perStatCap(134)).toBe(34);  // round(33.5) = 34
    expect(perStatCap(230)).toBe(58);  // round(57.5) = 58
  });
  test("a stat stops at the per-stat cap and everything stops at the total cap", () => {
    expect(canRaise({ ...BASE_STATS, strength: 22 }, "strength", 89)).toBe(false);
    expect(canRaise({ ...BASE_STATS, strength: 21 }, "strength", 89)).toBe(true);
    const full = { strength: 22, agility: 22, endurance: 22, control: 22, speed: 6, stamina: 10 }; // 89 spent
    expect(totalSpent(full)).toBe(89);
    expect(canRaise(full, "speed", 89)).toBe(false);
  });
  test("stat grade ladder: each grade covers 5 values", () => {
    expect([5, 6, 15, 16, 71, 80, 81].map(statGrade)).toEqual(["E", "E+", "D-", "D", "S-", "S", "S+"]);
  });
  test("rank grade ladder and the S threshold of 230", () => {
    expect([0, 15, 179, 180, 224, 229, 230].map(rankGrade)).toEqual(["E-", "E", "B+", "A-", "A+", "A+", "S"]);
  });
  test("no rank reaches S without the admin stat-cap reward", () => {
    expect(rankGrade(statCap("Sannin", 0))).not.toBe("S");
    expect(rankGrade(statCap("Sannin", 6))).toBe("S");
  });
});

test.describe("card effects", () => {
  test("grade tiers: only the letter counts, E and D unlock nothing", () => {
    expect(["E", "D+", "C-", "B", "A+", "S"].map(gradeTier)).toEqual([0, 0, 1, 2, 3, 4]);
  });
  test("effects unlock at B (sheen), A (foil, village) and S (holo, auras)", () => {
    expect(fxAllowed("glint", "C+")).toBe(false);
    expect(fxAllowed("glint", "B-")).toBe(true);
    expect(fxAllowed("village", "A-")).toBe(true);
    expect(fxAllowed("holo", "A+")).toBe(false);
    expect(fxAllowed("aura_lightning", "S")).toBe(true);
  });
});

test.describe("perk tree gate", () => {
  test("each elemental training doubles the next one's price", () => {
    let s = buyAll(START_TREE, "cc1");
    expect(perkCost(s, perkById("katon")).total).toBe(4);
    s = buyAll(s, "katon");
    expect(perkCost(s, perkById("fuuton")).total).toBe(8);
    s = buyAll(s, "fuuton");
    expect(perkCost(s, perkById("raiton")).total).toBe(16);
  });
  test("the discount comes off before the elemental multiplier", () => {
    const s = buyAll(START_TREE, "cc1", "study", "katon");
    expect(perkCost(s, perkById("fuuton"))).toMatchObject({ discount: 1, multiplier: 2, total: 6 }); // (4 − 1) × 2
  });
  test("Inner Gates and the elemental trees block each other, both ways", () => {
    const withGates = buyAll({ ...START_TREE, pp: 99 }, "cc1", "body1", "gates");
    expect(gate(withGates, perkById("katon")).ok).toBe(false);
    const withFire = buyAll({ ...START_TREE, pp: 99 }, "cc1", "katon", "body1");
    expect(gate(withFire, perkById("gates")).reason).toContain("Katon Training");
  });
  test("tiers cannot be skipped, and buying tier II retires tier I", () => {
    expect(gate(START_TREE, perkById("cc2")).reason).toContain("tier 1");
    const s = buyAll(START_TREE, "cc1", "cc2");
    expect(s.owned).toEqual(["cc2"]);
    expect(gate(s, perkById("cc1")).status).toBe("owned"); // a downgrade is refused
    expect(gate(s, perkById("katon")).ok).toBe(true);       // owning tier II still satisfies "requires tier I"
  });
  test("an OR requirement opens with either perk, and rank gates hold", () => {
    const s = buyAll({ ...START_TREE, pp: 99, rank: "Jounin" }, "cc1", "fuuton");
    expect(gate(s, perkById("gale")).ok).toBe(true);
    expect(gate({ ...s, rank: "Chunin" }, perkById("gale")).reason).toContain("Jounin");
  });
  test("points and core slots are checked last, and a refused buy changes nothing", () => {
    const poor = { ...START_TREE, pp: 1 };
    expect(gate(poor, perkById("cc1"))).toMatchObject({ ok: false, status: "available" });
    expect(buy(poor, perkById("cc1"))).toBe(poor);
    expect(gate({ ...START_TREE, core: 0 }, perkById("cc1")).reason).toContain("core");
  });
  test("every requirement names a perk that exists", () => {
    for (const p of PERKS) for (const g of p.requires ?? []) for (const id of g) expect(PERKS.map((q) => q.id)).toContain(id);
  });
});
