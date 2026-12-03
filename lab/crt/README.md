# Exploration B: SIGNAL/NOISE (three.js CRT)

A beige 1980s CRT on a desk, rendered in three.js. The screen runs **GT-OS**, a terminal "operating system"
drawn into a 2D canvas and fed through a custom CRT shader: barrel curvature, aperture grille, scanlines,
phosphor glow, chromatic aberration, VHS tracking noise, vertical roll and degauss wobble. Bloom spills
the screen light into the room.

**The monitor's physical knobs are the sabotage controls.**

| Knob | Breaks | Test |
|---|---|---|
| CONTRAST | phosphor haze → text contrast drops | `phosphor text contrast ≥ 4.5:1` (WCAG maths) |
| V-HOLD | picture starts rolling | `vertical hold is locked` |
| TRACKING | VHS noise band and jitter | `signal-to-noise ratio ≥ 20 dB` |
| DEGAUSS button | screen wobble, then every knob eases back to factory settings | (cleanse) |

The other tests are real checks on the live page: render loop health, résumé timeline integrity, an
accessible text mirror that matches the CRT buffer, font loading, and reduced-motion support.
`RUN_TESTS.BAT` runs in watch mode, so it re-runs whenever you let go of a knob.

## Run

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # static output in dist/ (≈250 KB gzipped JS, mostly three.js)
```

Controls: type commands or press 1–6, ↑↓ ⏎, click on the screen, Esc to go back, Tab to zoom, drag or scroll on knobs.
