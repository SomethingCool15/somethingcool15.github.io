// Unit tests for the card builder's data (src/content/card-builder.ts) and the example data's two copies.
import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { EXAMPLES } from "../src/content/game-card-examples";
import { parseChips, perkData, techniqueData, videoUrlOk, wrapTag, type TechniqueForm } from "../src/content/card-builder";

const FORM: TechniqueForm = {
  name: "Test", nameEnglish: "", rank: "B", element: "Suiton", power: "B", speed: "B", range: "5", drain: "2", drainResource: "Stamina",
  cooldown: "2", handseals: "3", shapes: ["Cone", "Circle"], requirements: "", videoUrl: "", description: "Hi", details: "",
};

test("the card pages and the builder use the same example data", () => {
  const ctx = { window: {} as { EXAMPLES?: unknown } };
  runInNewContext(readFileSync("public/game-cards/examples.js", "utf8"), ctx);
  expect(ctx.window.EXAMPLES).toEqual(JSON.parse(JSON.stringify(EXAMPLES)));
});

test("video links follow technique_video_url_ok()", () => {
  expect(videoUrlOk("https://res.cloudinary.com/x/video.mp4")).toBe(true);
  for (const bad of ["javascript:alert(1)", "file:///etc/passwd", "https://a b.com", 'https://x.com/"', "https://x.com/<", "http://" + "a".repeat(500)]) {
    expect(videoUrlOk(bad)).toBe(false);
  }
});

test("technique data takes its accent and badge from the element, like element_color()", () => {
  expect(techniqueData(FORM)).toMatchObject({ element: "Suiton", accentColor: "#2980B9", elementIconUrl: "img/suiton.png", elementAbbrev: null });
  expect(techniqueData({ ...FORM, element: "Taijutsu" })).toMatchObject({ elementIconUrl: "", elementAbbrev: "TA" });
});

test("technique data: shapes keep the game's order, empty fields get the game's defaults", () => {
  const d = techniqueData({ ...FORM, name: "  " });
  expect(d.aoeShapes).toEqual(["Circle", "Cone"]);
  expect(d.name).toBe("Unnamed technique");
  expect(d.requirements).toBe("None");
  expect(d.sections).toEqual([]);
  expect(techniqueData({ ...FORM, details: "- a\n- b" }).sections[0].blocks[0]).toEqual({ type: "prose", content: "- a\n- b" });
  expect(techniqueData({ ...FORM, videoUrl: "javascript:x" }).videoUrl).toBe("");
});

test("perk chips and accent", () => {
  expect(parseChips("Endurance: +1 step\n\ncontrol")).toEqual([{ label: "ENDURANCE", value: "+1 step" }, { label: "CONTROL", value: "" }]);
  const base = { name: "P", accentColor: "red", clan: "Uchiha", description: "", notes: "", chips: "", isUltimate: false, effect: "x" };
  expect(perkData(base)).toMatchObject({ accentColor: "#DDBE0D", clanIconUrl: "img/uchiha.png", effect: "" });
});

test("wrapTag wraps the selection, or a placeholder when nothing is selected", () => {
  expect(wrapTag("a fire jutsu", 2, 6, "[b]", "[/b]")).toEqual({ text: "a [b]fire[/b] jutsu", start: 5, end: 9 });
  expect(wrapTag("ab", 1, 1, "[i]", "[/i]").text).toBe("a[i]text[/i]b");
});
