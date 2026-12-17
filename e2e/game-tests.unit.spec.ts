// Unit tests for the recorded runs of the game's test suite (src/content/gameTests.ts): the data the "Run the game's own tests" window replays.
import { test, expect } from "@playwright/test";
import { BREAKS, GAME_RUN, GAME_TESTS } from "../src/content/gameTests";

const TOTAL = GAME_TESTS.reduce((n, t) => n + t.checks, 0);

test("the recorded run adds up: every check passed", () => {
  expect(GAME_TESTS.length).toBeGreaterThan(0);
  expect(TOTAL).toBe(GAME_RUN.passed);
});

test("test names are unique and are names, not paths or code", () => {
  const names = GAME_TESTS.map((t) => t.name);
  expect(new Set(names).size).toBe(names.length);
  expect(names.filter((n) => !/^[a-z][a-z0-9_]*$/.test(n))).toEqual([]);
});

test("every break is a run of the same suite with its failed checks listed", () => {
  expect(BREAKS.length).toBeGreaterThan(0);
  for (const b of BREAKS) {
    expect(b.passed + b.failed, `${b.key}: passed plus failed is the whole suite`).toBe(TOTAL);
    expect(b.failures, `${b.key}: one line for each failed check`).toHaveLength(b.failed);
    expect(b.failed).toBeGreaterThan(0);
  }
});

test("every failure names a test that is in the run, with a label", () => {
  const names = new Set(GAME_TESTS.map((t) => t.name));
  for (const b of BREAKS) {
    for (const f of b.failures) {
      expect(names.has(f.test), `${b.key}: ${f.test} is a test of the suite`).toBe(true);
      expect(f.label.length).toBeGreaterThan(3);
    }
  }
});

test("a break can only fail as many checks as its test has", () => {
  const checks = new Map(GAME_TESTS.map((t) => [t.name, t.checks]));
  for (const b of BREAKS) {
    const counts = new Map<string, number>();
    for (const f of b.failures) counts.set(f.test, (counts.get(f.test) ?? 0) + 1);
    for (const [name, n] of counts) expect(n, `${b.key}: ${name}`).toBeLessThanOrEqual(checks.get(name)!);
  }
});

test("break keys are unique, and nothing in the data is code or a file path", () => {
  const keys = BREAKS.map((b) => b.key);
  expect(new Set(keys).size).toBe(keys.length);
  const text = JSON.stringify({ GAME_TESTS, BREAKS });
  expect(text).not.toMatch(/\.dm\b|\\Tools|\/Tools|archive_savefiles|webhook|password/i);
});
