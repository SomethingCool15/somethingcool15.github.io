# gustavo tomazelli · portfolio

Live at **https://somethingcool15.github.io**

Next.js (App Router, static export) with hand-written canvas pieces. No UI or animation libraries.

| Piece | What it is |
|---|---|
| `ShardRun` | Hero canvas: a simulated nightly run across 10 shards. Flaky tests get fixed and re-run; real failures leave as bug tickets. |
| `BulkCancelViz` | Case study 01: one-request-per-order vs a single batched request against a ~20s websocket window. |
| `ShardWaitViz` | Case study 02: a Grafana/Loki-style runner-wait board (illustrative data). |
| `JsonFillViz` | Case study 03: a JSON config filling a claim screen field by field. |
| `NinjaScene` | Original pixel-art scene for Your Ninja Chapter. |
| `PageTests` | Real accessibility, layout, link and Web Vitals checks run in the visitor's browser, with sabotage switches. |
| `GameTests` | The game's own test suite, replayed. The suite needs BYOND, so these are recordings of real runs (`src/content/gameTests.ts`): one on the unchanged code, and one for each of four rules broken on purpose. Names and counts only, no game code. |
| `CommandPalette` | ⌘K / Ctrl+K / `/`. The Konami code opens the CRT lab. |
| `public/lab/crt` | The three.js CRT, built from `lab/crt` (its own Vite project). |

All content lives in `src/content/resume.ts`.

```bash
npm install
npm run dev          # http://localhost:3000
npm run build        # static site in out/
npm run test:e2e     # Playwright + axe against out/, desktop and mobile
```

Rebuild the CRT lab after changing it:

```bash
cd lab/crt && npm install && npx vite build --base /lab/crt/ --outDir ../../public/lab/crt --emptyOutDir
```

Every animation pauses off-screen and falls back to a static frame under `prefers-reduced-motion`.

## Deploying

GitHub Pages, via `.github/workflows/ci.yml`. Every push runs lint, build and the full Playwright suite.
On `main`, the same tested `out/` build is then deployed. If any test fails, nothing is published.
(Repo setting: **Settings → Pages → Source: GitHub Actions**.)
