import { fmtMonth, jobs, ninja, profile, skills } from "@/content/resume";
import Nav from "@/components/Nav";
import ShardRun from "@/components/ShardRun";
import BulkCancelViz from "@/components/BulkCancelViz";
import ShardWaitViz from "@/components/ShardWaitViz";
import JsonFillViz from "@/components/JsonFillViz";
import NinjaScene from "@/components/NinjaScene";
import NinjaPlayground from "@/components/ninja/NinjaPlayground";
import PageTests from "@/components/PageTests";
import GameTests from "@/components/GameTests";
import CommandPalette from "@/components/CommandPalette";
import Reveal from "@/components/Reveal";
import s from "./page.module.css";

const ext = { target: "_blank", rel: "noopener noreferrer" } as const;

const CASES = [
  {
    n: "01", company: "J.P. Morgan", title: <>The bulk cancel that <em className="serif">ran out of time</em></>,
    problem: "A newly released bulk action let traders amend or cancel many orders at once. Small batches were fine. Large ones timed out.",
    dig: "The API cancelled orders one at a time instead of sending the backend a single list. Large batches ran past the ~20-second websocket window and timed out partway through.",
    outcome: "I raised the defect with the evidence and worked with the developer on the fix: one request carrying the whole list.",
    viz: <BulkCancelViz />,
  },
  {
    n: "02", company: "Valstro", title: <>Ten shards and a <em className="serif">zero-flake</em> policy</>,
    problem: "Nightly end-to-end runs for an order management system, under a zero-tolerance policy for flaky tests. Every red result is either a bug to raise or a test to fix.",
    dig: "I optimised the pipeline from large to medium runners across 10 parallel shards, then customised Grafana, Loki and Tempo to watch results and spot runner starvation.",
    outcome: "Test results and runner starvation are visible at a glance, so nightly triage starts from data rather than guesswork.",
    viz: <ShardWaitViz />,
  },
  {
    n: "03", company: "Xtract360", title: <>Tests that <em className="serif">non-coders</em> can write</>,
    problem: "Every client's claim platform had different screens, IDs and navigation. Hand-writing Cypress for each one didn't scale.",
    dig: "I built a JSON-driven system that maps claim data onto any screen by reading screen IDs and UI metadata. A new screen means new JSON, not new code.",
    outcome: "Non-technical colleagues configure and run tests themselves, and a 4 AM nightly in Cypress Cloud reports before anyone's at their desk.",
    viz: <JsonFillViz />,
  },
];

export default function Home() {
  return (
    <>
      <Nav />
      <main id="top">
        {/* ---------------- HERO ---------------- */}
        <section className={s.hero}>
          <div className="wrap">
            <p className="eyebrow reveal">{profile.role} · {profile.company} · {profile.location}</p>
            <h1 className={`${s.h1} reveal`}>
              I find the bug<br /><em className="serif">before your users do.</em>
            </h1>
            <div className={`${s.heroRow} reveal`}>
              <p className={s.lead} data-contrast>
                I&apos;m Gustavo. I build Playwright frameworks, keep CI honest across parallel shards, and treat a flaky test as a bug.
                Off the clock, I&apos;m building a multiplayer ninja RPG with friends.
              </p>
              <div className={s.ctas}>
                <a className="btn btn--primary" href="#work">See the work</a>
                <a className="btn" href="#contact">Get in touch</a>
              </div>
            </div>
            <div className={`${s.heroViz} reveal`}><ShardRun /></div>
          </div>
        </section>

        {/* ---------------- WORK ---------------- */}
        <section id="work" className={s.section}>
          <div className="wrap">
            <header className={`${s.sectionHead} reveal`}>
              <p className="eyebrow">01 · Work</p>
              <h2>A bug, a pipeline and a framework, <em className="serif">up close.</em></h2>
            </header>
            <div className={s.cases}>
              {CASES.map((c) => (
                <article key={c.n} className={`${s.case} reveal`}>
                  <div className={s.caseText}>
                    <p className={s.caseMeta}><span>{c.n}</span>{c.company}</p>
                    <h3 className={s.caseTitle}>{c.title}</h3>
                    <dl className={s.caseDl}>
                      <div><dt>Problem</dt><dd data-contrast>{c.problem}</dd></div>
                      <div><dt>Digging in</dt><dd>{c.dig}</dd></div>
                      <div><dt>Outcome</dt><dd>{c.outcome}</dd></div>
                    </dl>
                  </div>
                  <div className={s.caseViz}>{c.viz}</div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ---------------- EXPERIENCE ---------------- */}
        <section id="experience" className={s.section}>
          <div className="wrap">
            <header className={`${s.sectionHead} reveal`}>
              <p className="eyebrow">02 · Experience</p>
              <h2>Five teams, <em className="serif">one obsession.</em></h2>
            </header>
            <ol className={s.jobs}>
              {jobs.map((j) => (
                <li key={j.id} className={`${s.job} reveal`}>
                  <p className={s.when}>{fmtMonth(j.start)} — {fmtMonth(j.end)}{!j.end && <span className={s.now}>now</span>}</p>
                  <div>
                    <h3 className={s.jobTitle}>{j.role} <span>· {j.company}</span></h3>
                    <p className={s.jobSummary} data-contrast>{j.summary}</p>
                    <details className={s.details}>
                      <summary>Details</summary>
                      <ul>{j.bullets.map((b) => <li key={b}>{b}</li>)}</ul>
                    </details>
                    <div className={s.tags}>{j.stack.map((t) => <span className="tag" key={t}>{t}</span>)}</div>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ---------------- NINJA ---------------- */}
        <section id="ninja" className={s.section}>
          <div className="wrap">
            <header className={`${s.sectionHead} reveal`}>
              <p className="eyebrow">03 · Side quest</p>
              <h2>{ninja.name}. <em className="serif">A game, tested like production.</em></h2>
            </header>
            <article className={`${s.ninja} reveal`}>
              <div className={s.ninjaArt}>
                <NinjaScene />
                <span className={s.ninjaBadge}>{ninja.status}</span>
              </div>
              <div className={s.ninjaBody}>
                <div>
                  <p className={s.ninjaPitch} data-contrast>{ninja.pitch} <span className={s.formerly}>(Formerly {ninja.formerly}.)</span></p>
                  <ul className={s.ninjaList}>{ninja.bullets.map((b) => <li key={b}>{b}</li>)}</ul>
                </div>
                <aside className={s.ninjaSide}>
                  <dl className={s.stats}>
                    {ninja.stats.map((x) => <div key={x.label}><dt>{x.label}</dt><dd>{x.value}</dd></div>)}
                  </dl>
                  <div className={s.tags}>{ninja.stack.map((t) => <span className="tag" key={t}>{t}</span>)}</div>
                  <a className="btn" href={ninja.url} {...ext}>Play on BYOND ↗</a>
                </aside>
              </div>
              <NinjaPlayground />
            </article>
            <GameTests />
          </div>
        </section>

        {/* ---------------- PROOF ---------------- */}
        <PageTests />

        {/* ---------------- TOOLKIT ---------------- */}
        <section id="toolkit" className={s.section}>
          <div className="wrap">
            <header className={`${s.sectionHead} reveal`}>
              <p className="eyebrow">Toolkit</p>
              <h2>What I reach for.</h2>
            </header>
            <div className={`${s.skills} reveal`}>
              {Object.entries(skills).map(([group, list]) => (
                <div key={group} className={s.skillGroup}>
                  <h3>{group}</h3>
                  <div className={s.tags}>{list.map((t) => <span className="tag" key={t}>{t}</span>)}</div>
                </div>
              ))}
              <div className={s.skillGroup}>
                <h3>Education</h3>
                <p className={s.edu} data-contrast>{profile.education}</p>
              </div>
            </div>
          </div>
        </section>

        {/* ---------------- CONTACT ---------------- */}
        <section id="contact" className={s.contact}>
          <div className="wrap">
            <p className="eyebrow reveal">05 · Contact</p>
            <h2 className={`${s.contactTitle} reveal`}>Got a test suite that <em className="serif">cries wolf?</em></h2>
            <p className={`${s.lead} reveal`} data-contrast>I&apos;m always up for talking test automation, CI that people trust, or game dev.</p>
            <div className={`${s.ctas} reveal`}>
              <a className="btn btn--primary" href={`mailto:${profile.email}`}>{profile.email}</a>
              <a className="btn" href={profile.linkedin} {...ext}>LinkedIn ↗</a>
              <a className="btn" href={profile.github} {...ext}>GitHub ↗</a>
            </div>
          </div>
        </section>
      </main>
      <footer className={s.footer}>
        <div className="wrap">
          <span>© {new Date().getFullYear()} {profile.name}</span>
          <span>Next.js · canvas · more tests than strictly necessary</span>
          <span>Press <kbd>⌘K</kbd> or <kbd>/</kbd></span>
        </div>
      </footer>
      <CommandPalette />
      <Reveal />
    </>
  );
}
