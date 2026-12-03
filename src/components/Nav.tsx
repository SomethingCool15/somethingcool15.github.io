"use client";
import { useEffect, useState } from "react";
import { useStatus } from "@/lib/status";
import s from "./Nav.module.css";

const LINKS = [
  { id: "work", label: "Work" },
  { id: "experience", label: "Experience" },
  { id: "ninja", label: "Side quest" },
  { id: "tests", label: "Proof" },
  { id: "contact", label: "Contact" },
];

export default function Nav() {
  const { checks, running } = useStatus();
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(scrollY > 12);
    on(); addEventListener("scroll", on, { passive: true }); return () => removeEventListener("scroll", on);
  }, []);
  const failed = checks.filter((c) => !c.ok).length;
  const label = !checks.length ? "checks pending" : running ? "running checks…" : failed ? `${failed} check${failed > 1 ? "s" : ""} failing` : `${checks.length}/${checks.length} checks green`;

  return (
    <header className={s.nav} data-scrolled={scrolled}>
      <div className={`wrap ${s.inner}`}>
        <a href="#top" className={s.mark}>
          <span className={s.glyph} aria-hidden>gt</span>
          <span className={s.name}>gustavo tomazelli</span><span className="sr-only">, back to top</span>
        </a>
        <nav data-nav aria-label="Sections">
          <ul className={s.links}>
            {LINKS.map((l) => <li key={l.id}><a href={`#${l.id}`} data-section={l.id}>{l.label}</a></li>)}
          </ul>
        </nav>
        <div className={s.right}>
          <a href="#tests" className={s.status} data-state={!checks.length || running ? "idle" : failed ? "fail" : "pass"} title="Live checks against this page">
            <i aria-hidden /> <span>{label}</span>
          </a>
          <button className={s.k} onClick={() => window.dispatchEvent(new Event("palette:open"))} aria-label="⌘K: open command palette">
            <kbd>⌘K</kbd>
          </button>
        </div>
      </div>
    </header>
  );
}
