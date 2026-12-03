// Turns the builder's form into the data object Your Ninja Chapter's card scripts expect.
// Pure functions, mirrored from the game's DM procs (named next to each), so they can be unit tested.

/** element_color() in Jutsu/Technique.dm, for the elements this builder offers. icon: a badge extracted from Icons/<Element>.dmi. */
export const ELEMENTS = [
  { name: "Katon", color: "#C0392B", icon: "img/katon.png" },
  { name: "Suiton", color: "#2980B9", icon: "img/suiton.png" },
  { name: "Raiton", color: "#F1C40F", icon: "img/raiton.png" },
  { name: "Fuuton", color: "#27AE60", icon: "img/fuuton.png" },
  { name: "Doton", color: "#8B5A2B", icon: "img/doton.png" },
  { name: "Ninjutsu", color: "#3B5BDB", icon: "" },
  { name: "Taijutsu", color: "#7CB342", icon: "" },
] as const;
export type ElementName = (typeof ELEMENTS)[number]["name"];

export const RANKS = ["S", "A", "B", "C", "D", "E"] as const;
export const GRADES = ["S+", "S", "S-", "A+", "A", "A-", "B+", "B", "B-", "C+", "C", "C-", "D+", "D", "D-", "E+", "E"] as const;
export const SHAPES = ["Circle", "Square", "Cone"] as const;
export const CLAN_MARKS = [
  { name: "None", url: "" }, { name: "Uchiha", url: "img/uchiha.png" }, { name: "Senju", url: "img/senju.png" },
  { name: "Hyuga", url: "img/hyuga.png" }, { name: "Nara", url: "img/nara.png" }, { name: "Uzumaki", url: "img/uzumaki.png" },
  { name: "Aburame", url: "img/aburame.png" },
] as const;

/** technique_video_url_ok(): only a plain http(s) address, no spaces, quotes or angle brackets, at most 500 characters. */
export function videoUrlOk(url: string) {
  if (!url || url.length > 500) return false;
  const lower = url.toLowerCase();
  if (!lower.startsWith("http://") && !lower.startsWith("https://")) return false;
  return ![" ", "\t", "\n", '"', "'", "<", ">"].some((bad) => url.includes(bad));
}

export type TechniqueForm = {
  name: string; nameEnglish: string; rank: string; element: ElementName;
  power: string; speed: string; range: string; drain: string; drainResource: "Chakra" | "Stamina"; cooldown: string; handseals: string;
  shapes: string[]; requirements: string; videoUrl: string; description: string; details: string;
};

export function techniqueData(f: TechniqueForm) {
  const el = ELEMENTS.find((e) => e.name === f.element) ?? ELEMENTS[0];
  const details = f.details.trim();
  return {
    name: f.name.trim() || "Unnamed technique",
    nameEnglish: f.nameEnglish.trim(),
    rank: f.rank,
    power: f.power, speed: f.speed, range: f.range, drain: f.drain,
    drainResource: f.drainResource, drainRate: "", drainEvery: 1, canDrain: true,
    cooldown: f.cooldown, blindness: 0, handseals: f.handseals,
    aoeShapes: SHAPES.filter((s) => f.shapes.includes(s)),
    requirements: f.requirements.trim() || "None",
    element: el.name,
    accentColor: el.color,
    elementIconUrl: el.icon,
    // with no icon the game writes the first two letters of the element instead
    elementAbbrev: el.icon ? null : el.name.slice(0, 2).toUpperCase(),
    rulingsIconUrl: "img/rulings.png",
    videoUrl: videoUrlOk(f.videoUrl.trim()) ? f.videoUrl.trim() : "",
    description: f.description,
    sections: details ? [{ title: "Further Details", locked: false, teaser: "", blocks: [{ type: "prose", content: details }] }] : [],
  };
}

export type PerkForm = {
  name: string; accentColor: string; clan: string; description: string; notes: string;
  chips: string; isUltimate: boolean; effect: string;
};

/** "Label: value" per line becomes a chip, as get_chips() builds them (the label in capitals). */
export function parseChips(text: string) {
  return text.split("\n").map((l) => l.trim()).filter(Boolean).map((l) => {
    const i = l.indexOf(":");
    return i < 0 ? { label: l.toUpperCase(), value: "" } : { label: l.slice(0, i).trim().toUpperCase(), value: l.slice(i + 1).trim() };
  }).slice(0, 6);
}

export function perkData(f: PerkForm) {
  return {
    name: f.name.trim() || "Unnamed perk",
    accentColor: /^#[0-9a-f]{6}$/i.test(f.accentColor) ? f.accentColor : "#DDBE0D",
    clanIconUrl: CLAN_MARKS.find((c) => c.name === f.clan)?.url ?? "",
    chips: parseChips(f.chips),
    description: f.description,
    notes: f.notes,
    isUltimate: f.isUltimate,
    effect: f.isUltimate ? f.effect : "",
  };
}

/** Wrap the selected part of a text in an inline tag, the way an admin types them in the game's builders. */
export function wrapTag(text: string, start: number, end: number, open: string, close: string) {
  const sel = text.slice(start, end) || "text";
  return { text: text.slice(0, start) + open + sel + close + text.slice(end), start: start + open.length, end: start + open.length + sel.length };
}
