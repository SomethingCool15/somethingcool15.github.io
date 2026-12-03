// Rules ported from Your Ninja Chapter (BYOND/DM). Each function names the DM proc it mirrors,
// so the portfolio behaves like the game. Pure functions only: the UI lives in components/ninja/.

// ---------------- stats, caps and grades ----------------

export const STATS = ["strength", "agility", "endurance", "control", "speed", "stamina"] as const;
export type Stat = (typeof STATS)[number];
export type Stats = Record<Stat, number>;

/** Character/Stats.dm: every stat starts at 1, stamina at 10 (15 in total). */
export const BASE_STATS: Stats = { strength: 1, agility: 1, endurance: 1, control: 1, speed: 1, stamina: 10 };

/** Village/Rank.dm: the stat cap each rank sets. */
export const RANKS = [
  { name: "Genin", cap: 89, order: 1 },
  { name: "Chunin", cap: 134, order: 2 },
  { name: "Tokubetsu Jounin", cap: 155, order: 3 },
  { name: "Jounin", cap: 179, order: 4 },
  { name: "Sannin", cap: 224, order: 5 },
] as const;
export type RankName = (typeof RANKS)[number]["name"];
export const rankOf = (name: RankName) => RANKS.find((r) => r.name === name)!;

/** total_stats(): the points spent, i.e. the sum minus the 15 every character starts with. */
export const totalSpent = (s: Stats) => STATS.reduce((n, k) => n + s[k], 0) - 15;

/** stat_cap = rank cap + stat_cap_bonus (the admin "Stat Cap" reward). */
export const statCap = (rank: RankName, bonus: number) => rankOf(rank).cap + bonus;

/** allocate_stats(): a single stat may not pass round(stat_cap / 4). DM's round() rounds halves up. */
export const perStatCap = (cap: number) => Math.floor(cap / 4 + 0.5);

/** allocate_stats(): both caps must allow it. */
export function canRaise(s: Stats, stat: Stat, cap: number) {
  return totalSpent(s) < cap && s[stat] < perStatCap(cap);
}

/** get_grade_stat(): a single stat's letter. Each grade covers 5 values. */
export function statGrade(v: number) {
  const ladder: [number, string][] = [[80, "S+"], [75, "S"], [70, "S-"], [65, "A+"], [60, "A"], [55, "A-"], [50, "B+"], [45, "B"], [40, "B-"], [35, "C+"], [30, "C"], [25, "C-"], [20, "D+"], [15, "D"], [10, "D-"], [5, "E+"]];
  for (const [min, g] of ladder) if (v > min) return g;
  return "E";
}

/** get_rank_grade(): the character's overall grade, from the total points spent. */
export function rankGrade(total: number) {
  const ladder: [number, string][] = [[230, "S"], [215, "A+"], [195, "A"], [180, "A-"], [165, "B+"], [150, "B"], [135, "B-"], [120, "C+"], [105, "C"], [90, "C-"], [75, "D+"], [60, "D"], [45, "D-"], [30, "E+"], [15, "E"]];
  for (const [min, g] of ladder) if (total >= min) return g;
  return "E-";
}

/** card_grade_tier(): only the letter matters. C 1, B 2, A 3, S 4; E and D unlock nothing. */
export const gradeTier = (grade: string) => ({ C: 1, B: 2, A: 3, S: 4 } as Record<string, number>)[grade.charAt(0).toUpperCase()] ?? 0;

// ---------------- the Shinobi card ----------------

export const VILLAGES = [
  { key: "konoha", name: "Konohagakure", short: "Konoha", kanji: "葉", ink: "#7a3420", tint: "#c46a3c", fx: "leaves" },
  { key: "suna", name: "Sunagakure", short: "Suna", kanji: "砂", ink: "#7a5212", tint: "#d39a3a", fx: "sand" },
  { key: "kiri", name: "Kirigakure", short: "Kiri", kanji: "霧", ink: "#1f4a6e", tint: "#4f86b4", fx: "mist" },
  { key: "missing", name: "Missing-nin", short: "Missing", kanji: "忍", ink: "#3c3c3c", tint: "#7d7d7d", fx: "stamp" }, // CardStyle.js has no palette for it: the default grey
] as const;
export type VillageKey = (typeof VILLAGES)[number]["key"];

/** UI/CardBuilder.dm card_fx_tiers: the grade tier each effect needs. */
export const CARD_FX = [
  { key: "none", name: "None", tier: 0 },
  { key: "glint", name: "Sheen", tier: 2 },
  { key: "foil", name: "Metal foil", tier: 3 },
  { key: "village", name: "Village effect", tier: 3 },
  { key: "holo", name: "Holo sheen", tier: 4 },
  { key: "aura_fire", name: "Fire aura", tier: 4 },
  { key: "aura_water", name: "Water aura", tier: 4 },
  { key: "aura_wind", name: "Wind aura", tier: 4 },
  { key: "aura_earth", name: "Earth aura", tier: 4 },
  { key: "aura_lightning", name: "Lightning aura", tier: 4 },
] as const;
export type FxKey = (typeof CARD_FX)[number]["key"];

/** UI/CardBuilder.dm card_fx_tiers, frame animations. */
export const FRAME_FX = [
  { key: "none", name: "None", tier: 0 },
  { key: "seals", name: "Glowing seals", tier: 2 },
  { key: "pulse", name: "Pulsing stamp", tier: 3 },
  { key: "shimmer", name: "Shimmering edge", tier: 3 },
  { key: "burn", name: "Burning edge", tier: 4 },
] as const;
export type FrameFxKey = (typeof FRAME_FX)[number]["key"];
export const frameFxAllowed = (fx: FrameFxKey, grade: string) => gradeTier(grade) >= FRAME_FX.find((f) => f.key === fx)!.tier;

/** UI/CardStyle.js LAYOUTS and FRAMES (the ones a player can pick). */
export const CARD_LAYOUTS = [["classic", "Classic"], ["minimal", "Minimal"], ["poster", "Poster"], ["banner", "Wide banner"], ["ledger", "Ledger"], ["bingo", "Bingo book"]] as const;
export const CARD_FRAMES = [["seal", "Seal tag"], ["plain", "Plain"], ["double", "Double rule"], ["torn", "Torn paper"], ["scroll", "Scroll"]] as const;
export const TIER_GRADE = ["", "C", "B", "A", "S"];

/** card_effect_allowed(): a grade effect needs the CURRENT grade's tier. */
export const fxAllowed = (fx: FxKey, grade: string) => gradeTier(grade) >= CARD_FX.find((f) => f.key === fx)!.tier;

// ---------------- the perk tree ----------------

export type Perk = {
  id: string;
  name: string;
  x: number; y: number;            // grid cell; halves allowed (the game snaps to half cells on a 25 × 20 grid)
  pp: number;                      // pp_cost
  core?: boolean;                  // is_core: also spends a core slot
  line?: string; tier?: number;    // perk_line / perk_tier
  requires?: string[][];           // [[a, b], [c]] = (a OR b) AND c
  rank?: RankName;                 // a rank gate in its requirements
  elemental?: boolean;             // one of the five elemental trainings
  blocksElemental?: boolean;       // blocks_elemental_perks
  discount?: number;               // perk_cost_discount effect
  text: string;
};

// Sample catalogue (the game's real perks are built by admins in game). The rules applied to it are the real ones.
export const PERKS: Perk[] = [
  { id: "cc1", name: "Chakra Control I", x: 3, y: 3, pp: 2, core: true, line: "Chakra Control", tier: 1, text: "Steady chakra flow. The root of every ninjutsu branch." },
  { id: "cc2", name: "Chakra Control II", x: 4, y: 3, pp: 4, line: "Chakra Control", tier: 2, requires: [["cc1"]], text: "Finer moulding. Owning it retires tier I, with no refund." },
  { id: "cc3", name: "Chakra Control III", x: 5, y: 3, pp: 6, line: "Chakra Control", tier: 3, requires: [["cc2"]], rank: "Chunin", text: "Near-perfect control. Chunin and above." },
  { id: "katon", name: "Katon Training", x: 1, y: 1, pp: 4, elemental: true, requires: [["cc1"]], text: "Fire release." },
  { id: "fuuton", name: "Fuuton Training", x: 2, y: 1, pp: 4, elemental: true, requires: [["cc1"]], text: "Wind release." },
  { id: "raiton", name: "Raiton Training", x: 3, y: 1, pp: 4, elemental: true, requires: [["cc1"]], text: "Lightning release." },
  { id: "suiton", name: "Suiton Training", x: 4, y: 1, pp: 4, elemental: true, requires: [["cc1"]], text: "Water release." },
  { id: "doton", name: "Doton Training", x: 5, y: 1, pp: 4, elemental: true, requires: [["cc1"]], text: "Earth release." },
  { id: "gale", name: "Scorching Gale", x: 1.5, y: 2.4, pp: 6, core: true, requires: [["katon", "fuuton"]], rank: "Jounin", text: "An OR requirement: either fire or wind training opens it. Jounin and above." },
  { id: "study", name: "Efficient Study", x: 1, y: 4.6, pp: 3, discount: 1, text: "Every perk bought after this costs 1 point less." },
  { id: "body1", name: "Body Conditioning", x: 3, y: 4.6, pp: 3, core: true, text: "Hard training. The start of the taijutsu branch." },
  { id: "gates", name: "Inner Gates", x: 4.5, y: 4.6, pp: 8, blocksElemental: true, requires: [["body1"]], text: "Pure taijutsu. Shuts every elemental tree, and can't be bought while you own one." },
];
export const perkById = (id: string) => PERKS.find((p) => p.id === id)!;

export type TreeState = { owned: string[]; pp: number; core: number; rank: RankName };
export const START_TREE: TreeState = { owned: [], pp: 30, core: 11, rank: "Genin" };

/** The game's live view of ownership: buying tier N of a line retires the lower tiers (GrantPerk). */
export const ownsAtLeast = (s: TreeState, p: Perk) => s.owned.includes(p.id) || (!!p.line && s.owned.some((o) => { const q = perkById(o); return q.line === p.line && (q.tier ?? 0) > (p.tier ?? 0); }));

const elementalOwned = (s: TreeState) => s.owned.filter((o) => perkById(o).elemental).length;

/** ElementalTrainingMultiplier(): ×2 for each elemental training already owned. */
export const elementalMultiplier = (s: TreeState, p: Perk) => (p.elemental ? 2 ** elementalOwned(s) : 1);

/** PerkPurchaseCost(): (pp_cost − discount) × 2^(elemental trainings owned), never below 0. */
export function perkCost(s: TreeState, p: Perk) {
  const discount = s.owned.reduce((n, o) => n + (perkById(o).discount ?? 0), 0);
  const base = Math.max(0, Math.round(p.pp - discount));
  return { base: p.pp, discount, multiplier: elementalMultiplier(s, p), total: base * elementalMultiplier(s, p) };
}

export type Gate = { ok: boolean; status: "owned" | "available" | "locked"; reason: string };

/** AttemptBuyPerk(): the checks in the game's order. The first failure ends it. */
export function gate(s: TreeState, p: Perk): Gate {
  if (ownsAtLeast(s, p)) return { ok: false, status: "owned", reason: "You own this." };
  if (p.elemental && s.owned.some((o) => perkById(o).blocksElemental)) return { ok: false, status: "locked", reason: "Inner Gates shuts you out of the elemental trees." };
  if (p.blocksElemental && elementalOwned(s) > 0) return { ok: false, status: "locked", reason: `You already own ${perkById(s.owned.find((o) => perkById(o).elemental)!).name}.` };
  if (p.line && p.tier && p.tier > 1) {
    const prev = Math.max(0, ...PERKS.filter((q) => q.line === p.line && (q.tier ?? 0) < p.tier!).map((q) => q.tier ?? 0));
    const have = Math.max(0, ...s.owned.map(perkById).filter((q) => q.line === p.line).map((q) => q.tier ?? 0));
    if (prev > 0 && have < prev) return { ok: false, status: "locked", reason: `Needs ${p.line} tier ${prev} first.` };
  }
  for (const group of p.requires ?? []) {
    if (!group.some((id) => ownsAtLeast(s, perkById(id)))) return { ok: false, status: "locked", reason: `Requires ${group.map((id) => perkById(id).name).join(" or ")}.` };
  }
  if (p.rank && rankOf(s.rank).order < rankOf(p.rank).order) return { ok: false, status: "locked", reason: `Requires the rank of ${p.rank}.` };
  const cost = perkCost(s, p).total;
  if (s.pp < cost) return { ok: false, status: "available", reason: `Not enough points (have ${s.pp}, need ${cost}).` };
  if (p.core && s.core < 1) return { ok: false, status: "available", reason: "Not enough core slots." };
  return { ok: true, status: "available", reason: cost !== p.pp ? `Costs ${cost} points.` : "" };
}

/** The last step of AttemptBuyPerk(): pay, then GrantPerk() (which retires lower tiers of the same line). */
export function buy(s: TreeState, p: Perk): TreeState {
  if (!gate(s, p).ok) return s;
  const owned = s.owned.filter((o) => !(p.line && perkById(o).line === p.line));
  return { ...s, owned: [...owned, p.id], pp: s.pp - perkCost(s, p).total, core: s.core - (p.core ? 1 : 0) };
}
