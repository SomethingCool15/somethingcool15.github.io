// Recorded runs of the game's own test suite (Tools/Tests/Run-Tests.ps1 in the private game repository).
// The suite needs BYOND, so a browser cannot run it. Each run below was made for real on 17 December 2026:
// once on the unchanged code, and once for each break, with that one rule broken in the code. Names and counts only; no game code.

export type GameTest = { name: string; checks: number; seconds: number };
export type Break = { key: string; label: string; hint: string; passed: number; failed: number; seconds: number; failures: { test: string; label: string }[] };

export const GAME_RUN = {
  recorded: "17 December 2026",
  passed: 519,
  seconds: 14,
};

export const GAME_TESTS: GameTest[] = [
  { name: "action_log_cap", checks: 5, seconds: 0.3 },
  { name: "archive_saves", checks: 5, seconds: 0.0 },
  { name: "entry_saves", checks: 2, seconds: 0.0 },
  { name: "object_saves", checks: 2, seconds: 0.1 },
  { name: "bans", checks: 13, seconds: 0.0 },
  { name: "blindness_cinematic", checks: 14, seconds: 0.0 },
  { name: "card_control", checks: 2, seconds: 0.0 },
  { name: "catalogue_boot", checks: 2, seconds: 0.0 },
  { name: "charbox_ink", checks: 12, seconds: 0.0 },
  { name: "core_library_panel", checks: 6, seconds: 0.0 },
  { name: "creation_theme", checks: 2, seconds: 0.0 },
  { name: "cutscene_audience", checks: 13, seconds: 0.0 },
  { name: "cutscene_beats", checks: 22, seconds: 0.0 },
  { name: "delivery", checks: 23, seconds: 0.0 },
  { name: "exp", checks: 86, seconds: 10.0 },
  { name: "fixed_look", checks: 5, seconds: 0.0 },
  { name: "fuuin_seals", checks: 73, seconds: 0.0 },
  { name: "hud_tick", checks: 3, seconds: 0.0 },
  { name: "lag_watch", checks: 3, seconds: 0.0 },
  { name: "lanterns", checks: 3, seconds: 0.8 },
  { name: "light_mode_gone", checks: 4, seconds: 0.0 },
  { name: "long_lists", checks: 6, seconds: 0.0 },
  { name: "missions", checks: 12, seconds: 0.0 },
  { name: "no_thinking", checks: 2, seconds: 0.0 },
  { name: "perk_catalogue_icon", checks: 11, seconds: 0.1 },
  { name: "perk_items", checks: 14, seconds: 0.0 },
  { name: "perk_save", checks: 5, seconds: 0.0 },
  { name: "quick_roleplay", checks: 14, seconds: 0.0 },
  { name: "save_type_counts", checks: 5, seconds: 0.0 },
  { name: "seals", checks: 17, seconds: 1.4 },
  { name: "skin_targets", checks: 1, seconds: 0.0 },
  { name: "smoke", checks: 4, seconds: 0.0 },
  { name: "technique_names", checks: 3, seconds: 0.0 },
  { name: "test_framework", checks: 26, seconds: 0.0 },
  { name: "theme_picker", checks: 10, seconds: 0.0 },
  { name: "title_logo", checks: 12, seconds: 0.0 },
  { name: "window_grounds", checks: 6, seconds: 0.0 },
  { name: "catalog_migration", checks: 29, seconds: 0.4 },
  { name: "catalog_admin_procs", checks: 22, seconds: 0.1 },
  { name: "catalog_saves", checks: 16, seconds: 0.3 },
  { name: "content_log_save", checks: 4, seconds: 0.0 },
];

export const BREAKS: Break[] = [
  {
    key: "seal", label: "Unseal the tongue", hint: "a sealed word inside quotes is no longer caught",
    passed: 512, failed: 7, seconds: 14,
    failures: [
      { test: "fuuin_seals", label: "a sealed word in quotes stops a roleplay post" },
      { test: "fuuin_seals", label: "a sealed phrase in the second quote stops it too" },
      { test: "fuuin_seals", label: "a third person post is checked too" },
      { test: "fuuin_seals", label: "a sealed word in curly quotes stops a post" },
      { test: "fuuin_seals", label: "a dash inside curly quotes does not end the quote" },
      { test: "fuuin_seals", label: "a straight quote and a curly one are both checked" },
      { test: "fuuin_seals", label: "a stopped post comes back as the draft" },
    ],
  },
  {
    key: "log", label: "Uncap the action log", hint: "the combat log grows without a limit again",
    passed: 517, failed: 2, seconds: 14,
    failures: [
      { test: "action_log_cap", label: "the log keeps only the newest entries" },
      { test: "action_log_cap", label: "the oldest entries are the ones removed" },
    ],
  },
  {
    key: "star", label: "Let ** through", hint: "a double star starts a quick roleplay post",
    passed: 518, failed: 1, seconds: 14,
    failures: [
      { test: "quick_roleplay", label: "a double star does not" },
    ],
  },
  {
    key: "lamps", label: "Leave the lanterns dark", hint: "lanterns stay unlit at night",
    passed: 518, failed: 1, seconds: 14,
    failures: [
      { test: "lanterns", label: "at night every outdoor lantern is lit" },
    ],
  },
];
