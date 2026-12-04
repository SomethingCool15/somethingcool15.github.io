"use client";
// A small version of the game's technique and perk builders: edit the form, and the real card
// (Your Ninja Chapter's own script) redraws live from the data, as it does in game.
import { useRef, useState } from "react";
import { CLAN_MARKS, ELEMENTS, GRADES, RANKS, SHAPES, perkData, techniqueData, videoUrlOk, wrapTag, type PerkForm, type TechniqueForm } from "@/content/card-builder";
import { EXAMPLES } from "@/content/game-card-examples";
import GameCard from "./GameCard";
import s from "./Ninja.module.css";

const T = EXAMPLES.technique;
const KATON: TechniqueForm = {
  name: T.name, nameEnglish: T.nameEnglish, rank: T.rank, element: "Katon", power: T.power, speed: T.speed, range: T.range,
  drain: T.drain, drainResource: "Chakra", cooldown: T.cooldown, handseals: T.handseals, shapes: [...T.aoeShapes],
  requirements: T.requirements, videoUrl: T.videoUrl, description: T.description, details: T.sections[0].blocks[0].content,
};
const BLANK_TECH: TechniqueForm = {
  name: "Suiton: Mizurappa", nameEnglish: "Water Release: Violent Water Wave", rank: "B", element: "Suiton", power: "B", speed: "B+", range: "8",
  drain: "3", drainResource: "Chakra", cooldown: "3", handseals: "4", shapes: ["Cone"], requirements: "Suiton Training", videoUrl: "",
  description: "The user spits a torrent of water that hits like a [b]battering ram[/b].", details: "- Edit me: lines that start with a dash become bullets.",
};
const P = EXAMPLES.perk;
const MASTERY: PerkForm = { name: P.name, accentColor: P.accentColor, clan: "Uchiha", description: P.description, notes: P.notes, chips: "", isUltimate: false, effect: "" };
const BLANK_PERK: PerkForm = {
  name: "Iron Will", accentColor: "#DDBE0D", clan: "None", description: "Years of hard missions have made this shinobi hard to break.",
  notes: "Resists the first [databook=Genjutsu][color=purple]genjutsu[/color][/databook] each fight.", chips: "Endurance: +1 step\nControl: +1 step", isUltimate: false, effect: "",
};

const COLOURS = ["red", "orange", "yellow", "green", "blue", "purple", "white"];

export default function CardBuilder() {
  const [mode, setMode] = useState<"technique" | "perk">("technique");
  const [tech, setTech] = useState<TechniqueForm>(KATON);
  const [perk, setPerk] = useState<PerkForm>(MASTERY);
  const lastArea = useRef<{ el: HTMLTextAreaElement; set: (v: string) => void } | null>(null);
  const [colour, setColour] = useState("yellow");

  const t = <K extends keyof TechniqueForm>(k: K, v: TechniqueForm[K]) => setTech((f) => ({ ...f, [k]: v }));
  const p = <K extends keyof PerkForm>(k: K, v: PerkForm[K]) => setPerk((f) => ({ ...f, [k]: v }));
  const data = mode === "technique" ? techniqueData(tech) : perkData(perk);
  const videoBad = mode === "technique" && tech.videoUrl.trim() !== "" && !videoUrlOk(tech.videoUrl.trim());

  // the inline-tag toolbar works on whichever text box was used last
  const area = (value: string, set: (v: string) => void, id: string, label: string, rows = 4) => (
    <div className={s.field}>
      <label htmlFor={id} className={s.small}>{label}</label>
      <textarea id={id} className={s.textarea} rows={rows} value={value} onChange={(e) => set(e.target.value)}
        onFocus={(e) => { lastArea.current = { el: e.currentTarget, set }; }} />
    </div>
  );
  const tag = (open: string, close: string) => {
    const a = lastArea.current; if (!a) return;
    const r = wrapTag(a.el.value, a.el.selectionStart, a.el.selectionEnd, open, close);
    a.set(r.text);
    requestAnimationFrame(() => { a.el.focus(); a.el.setSelectionRange(r.start, r.end); });
  };
  const input = (id: string, label: string, value: string, set: (v: string) => void, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div className={s.field}>
      <label htmlFor={id} className={s.small}>{label}</label>
      <input id={id} className={s.input} value={value} onChange={(e) => set(e.target.value)} {...props} />
    </div>
  );
  const select = (id: string, label: string, value: string, set: (v: string) => void, options: readonly string[]) => (
    <div className={s.field}>
      <label htmlFor={id} className={s.small}>{label}</label>
      <select id={id} className={s.select} value={value} onChange={(e) => set(e.target.value)}>{options.map((o) => <option key={o}>{o}</option>)}</select>
    </div>
  );

  return (
    <div className={s.builder}>
      <div className={s.builderForm}>
        <div className={s.chips} role="group" aria-label="Card type">
          <button className={s.pill} aria-pressed={mode === "technique"} onClick={() => setMode("technique")}>Technique</button>
          <button className={s.pill} aria-pressed={mode === "perk"} onClick={() => setMode("perk")}>Perk</button>
          <span className={s.small} style={{ marginLeft: "auto", alignSelf: "center" }}>Start from:</span>
          {mode === "technique"
            ? <><button className={s.pill} onClick={() => setTech(KATON)}>Gouka Mekkyaku</button><button className={s.pill} onClick={() => setTech(BLANK_TECH)}>B-rank water</button></>
            : <><button className={s.pill} onClick={() => setPerk(MASTERY)}>Mastery of Body</button><button className={s.pill} onClick={() => setPerk(BLANK_PERK)}>Iron Will</button></>}
        </div>

        <div className={s.tagBar} role="toolbar" aria-label="Inline tags">
          <span className={s.small}>Tags for the text box you last used:</span>
          <button className={s.tagBtn} onClick={() => tag("[i]", "[/i]")}><i>i</i></button>
          <button className={s.tagBtn} onClick={() => tag("[b]", "[/b]")}><b>b</b></button>
          <button className={s.tagBtn} onClick={() => tag("[u]", "[/u]")}><u>u</u></button>
          <select aria-label="Tag colour" className={s.tagSelect} value={colour} onChange={(e) => setColour(e.target.value)}>{COLOURS.map((c) => <option key={c}>{c}</option>)}</select>
          <button className={s.tagBtn} onClick={() => tag(`[color=${colour}]`, "[/color]")}>colour</button>
          <button className={s.tagBtn} onClick={() => tag("[databook=Page]", "[/databook]")}>link</button>
        </div>

        {mode === "technique" ? (
          <>
            <div className={s.twoFields}>
              {input("b-name", "Name", tech.name, (v) => t("name", v))}
              {input("b-eng", "English name", tech.nameEnglish, (v) => t("nameEnglish", v))}
            </div>
            <div className={s.threeFields}>
              {select("b-rank", "Rank", tech.rank, (v) => t("rank", v), RANKS)}
              {select("b-el", "Element", tech.element, (v) => t("element", v as TechniqueForm["element"]), ELEMENTS.map((e) => e.name))}
              {select("b-res", "Drains", tech.drainResource, (v) => t("drainResource", v as TechniqueForm["drainResource"]), ["Chakra", "Stamina"])}
            </div>
            <div className={s.sixFields}>
              {select("b-pow", "Power", tech.power, (v) => t("power", v), GRADES)}
              {select("b-spd", "Speed", tech.speed, (v) => t("speed", v), GRADES)}
              {input("b-rng", "Range", tech.range, (v) => t("range", v), { inputMode: "numeric" })}
              {input("b-drn", "Drain", tech.drain, (v) => t("drain", v), { inputMode: "numeric" })}
              {input("b-cd", "Cooldown", tech.cooldown, (v) => t("cooldown", v), { inputMode: "numeric" })}
              {input("b-seal", "Seals", tech.handseals, (v) => t("handseals", v), { inputMode: "numeric" })}
            </div>
            <div className={s.field}>
              <span className={s.small}>Cast shapes</span>
              <div className={s.chips}>
                {SHAPES.map((sh) => (
                  <label key={sh} className={s.check}>
                    <input type="checkbox" checked={tech.shapes.includes(sh)} onChange={(e) => t("shapes", e.target.checked ? [...tech.shapes, sh] : tech.shapes.filter((x) => x !== sh))} /> {sh}
                  </label>
                ))}
              </div>
            </div>
            {input("b-req", "Requirements", tech.requirements, (v) => t("requirements", v))}
            {input("b-vid", "Video link (optional)", tech.videoUrl, (v) => t("videoUrl", v), { inputMode: "url", "aria-invalid": videoBad })}
            {videoBad && <p className={s.warn}>The game only accepts a plain http(s) link with no spaces or quotes, so the card leaves the video out.</p>}
            {area(tech.description, (v) => t("description", v), "b-desc", "Description")}
            {area(tech.details, (v) => t("details", v), "b-det", "Further details (a line starting with “- ” is a bullet)", 5)}
          </>
        ) : (
          <>
            <div className={s.threeFields}>
              {input("p-name", "Name", perk.name, (v) => p("name", v))}
              {select("p-clan", "Clan mark", perk.clan, (v) => p("clan", v), CLAN_MARKS.map((c) => c.name))}
              {input("p-acc", "Accent", perk.accentColor, (v) => p("accentColor", v), { type: "color" })}
            </div>
            {area(perk.description, (v) => p("description", v), "p-desc", "Description")}
            {area(perk.notes, (v) => p("notes", v), "p-notes", "Note (drawn in the accent colour)")}
            {area(perk.chips, (v) => p("chips", v), "p-chips", "Stat chips, one “Label: value” per line", 2)}
            <label className={s.check}><input type="checkbox" checked={perk.isUltimate} onChange={(e) => p("isUltimate", e.target.checked)} /> Ultimate perk (animated card and an effect section)</label>
            {perk.isUltimate && area(perk.effect, (v) => p("effect", v), "p-eff", "Ultimate effect", 2)}
          </>
        )}
        <details className={s.json}>
          <summary>Data sent to the card</summary>
          <pre>{JSON.stringify(data, null, 2)}</pre>
        </details>
      </div>

      <div className={s.builderCard}>
        {/* the note sits above the card: nothing below it moves when the card changes size */}
        <p className={s.cardNote}>Redrawn from the data on every edit, the way the game’s builders preview a card.</p>
        <div className={s.builderCardBox}>
          <GameCard kind={mode} data={data} title={`Live ${mode} card: ${data.name}`} key={mode} />
        </div>
      </div>
    </div>
  );
}
