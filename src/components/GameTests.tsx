"use client";
// The game's own test suite, replayed. The suite needs BYOND, so it cannot run in a browser: these are recordings
// of real runs (src/content/gameTests.ts). Each "break" is a real run with one rule broken in the game's code.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BREAKS, GAME_RUN, GAME_TESTS } from "@/content/gameTests";
import s from "./GameTests.module.css";

const TOTAL_CHECKS = GAME_TESTS.reduce((n, t) => n + t.checks, 0);
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function GameTests() {
  const [active, setActive] = useState<string | null>(null);
  const [shown, setShown] = useState(0);
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(false);
  const [started, setStarted] = useState(false);
  const runId = useRef(0);
  const panel = useRef<HTMLDivElement>(null);
  const log = useRef<HTMLDivElement>(null);

  const broken = useMemo(() => BREAKS.find((b) => b.key === active) ?? null, [active]);
  const failedIn = useMemo(() => {
    const m = new Map<string, number>();
    for (const f of broken?.failures ?? []) m.set(f.test, (m.get(f.test) ?? 0) + 1);
    return m;
  }, [broken]);

  const run = useCallback(async () => {
    const id = ++runId.current;
    setRunning(true); setDone(false); setShown(0);
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    for (let i = 1; i <= GAME_TESTS.length; i++) {
      if (!reduced) await wait(45);
      if (id !== runId.current) return; // a newer run took over
      setShown(i);
    }
    setRunning(false); setDone(true);
  }, []);

  // Run once when the panel scrolls into view.
  useEffect(() => {
    const el = panel.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting && !started) { setStarted(true); run(); } }, { rootMargin: "-20% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [run, started]);

  // The command palette can ask for a run.
  useEffect(() => {
    const onRun = () => { setStarted(true); run(); };
    window.addEventListener("gametests:run", onRun);
    return () => window.removeEventListener("gametests:run", onRun);
  }, [run]);

  // Keep the newest row in view inside the log, not the page.
  useEffect(() => {
    const el = log.current;
    if (el && running) el.scrollTop = el.scrollHeight;
  }, [shown, running]);

  const pick = (key: string) => { setActive((cur) => (cur === key ? null : key)); setStarted(true); setTimeout(run, 0); };
  const restore = () => { setActive(null); setTimeout(run, 0); };

  const failed = broken?.failed ?? 0;
  const passed = broken?.passed ?? GAME_RUN.passed;
  const seconds = broken?.seconds ?? GAME_RUN.seconds;
  const summary = `${GAME_TESTS.length} tests, ${TOTAL_CHECKS} checks: ${passed} passed, ${failed} failed (${seconds} s).`;

  return (
    <div id="game-tests" ref={panel} className={s.wrap} aria-labelledby="game-tests-title">
      <div className={s.intro}>
        <h3 id="game-tests-title">Run the game&apos;s own tests. <em className="serif">Then break it.</em></h3>
        <p className={s.lead} data-contrast>
          Every pull request to the game compiles it and runs {GAME_TESTS.length} test files ({TOTAL_CHECKS} checks) on a headless server.
          That needs BYOND, so a browser can&apos;t run it. This is a recording of a real run. Each switch is a real run with one rule broken in the code.
        </p>
      </div>

      <div className={s.grid}>
        <div className={s.panel}>
          <div className={s.panelHead}>
            <span className={s.cmd}>$ powershell Tools\Tests\Run-Tests.ps1 <span>--recorded</span></span>
            <button className={s.run} onClick={run} disabled={running}>{running ? "running…" : "▶ run"}</button>
          </div>
          <div className={s.log} ref={log} tabIndex={0} role="group" aria-label="Test results of the game" aria-busy={running}>
            <p className={s.dim}>Compile: 0 errors · running {GAME_TESTS.length} tests</p>
            <ol className={s.list}>
              {GAME_TESTS.slice(0, shown).map((t, i) => {
                const bad = failedIn.get(t.name) ?? 0;
                return (
                  <li key={t.name} className={bad ? s.bad : s.ok}>
                    <span className={s.mark}>{bad ? "✘" : "✓"}</span>
                    <span className={s.idx}>{String(i + 1).padStart(2, " ")}</span>
                    {t.name} <span className={s.dim}>{bad ? `${bad} of ${t.checks} checks failed` : `${t.checks} checks`} ({t.seconds.toFixed(1)} s)</span>
                  </li>
                );
              })}
            </ol>
            {done && broken && (
              <div className={s.fails}>
                <p className={s.dim}>What failed:</p>
                {broken.failures.map((f) => (
                  <p key={f.label} className={s.failLine}>FAIL {f.test}: {f.label}</p>
                ))}
              </div>
            )}
          </div>
          <div className={s.foot}>
            {done ? (
              <p className={s.summary}>
                <span className={failed ? s.badText : s.okText}>{summary}</span>{" "}
                <span className={s.dim}>{failed ? `${failed} check${failed > 1 ? "s" : ""} failed.` : "All checks passed."}</span>
              </p>
            ) : (
              <p className={s.dim}>{running ? "running…" : "press run"}</p>
            )}
          </div>
          <p className="sr-only" role="status">{done ? `Run finished: ${passed} checks passed, ${failed} failed.` : ""}</p>
        </div>

        <div className={s.side}>
          <h4 className={s.sideTitle}>Break a rule</h4>
          <p className={s.sideLead}>One at a time. Each is the real result of the suite with that line of the game broken.</p>
          <div className={s.switches}>
            {BREAKS.map((b) => (
              <button key={b.key} className={s.switch} role="switch" aria-checked={active === b.key} onClick={() => pick(b.key)}>
                <span className={s.knob} aria-hidden />
                <span><b>{b.label}</b><small>{b.hint}</small></span>
              </button>
            ))}
          </div>
          <button className={s.cleanse} onClick={restore} disabled={!active}>Restore the code</button>
          <p className={s.note}>Recorded {GAME_RUN.recorded}. Names and counts only, no game code.</p>
        </div>
      </div>
    </div>
  );
}
