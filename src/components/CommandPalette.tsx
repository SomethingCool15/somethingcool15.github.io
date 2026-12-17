"use client";
// ⌘K / Ctrl+K / "/" command palette, built on the native <dialog> element.
import { useEffect, useMemo, useRef, useState } from "react";
import { profile } from "@/content/resume";
import { statusStore } from "@/lib/status";
import s from "./CommandPalette.module.css";

type Item = { group: string; label: string; hint?: string; run: () => void };
const go = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];

export default function CommandPalette() {
  const dlg = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const [toast, setToast] = useState<string | null>(null);

  const items: Item[] = useMemo(() => [
    { group: "Go to", label: "Work: case studies", run: () => go("work") },
    { group: "Go to", label: "Experience", run: () => go("experience") },
    { group: "Go to", label: "Your Ninja Chapter", run: () => go("ninja") },
    { group: "Go to", label: "The game's tests", run: () => go("game-tests") },
    { group: "Go to", label: "Test this page", run: () => go("tests") },
    { group: "Go to", label: "Contact", run: () => go("contact") },
    { group: "Contact", label: "Copy email address", hint: profile.email, run: () => { navigator.clipboard?.writeText(profile.email); flash("Email copied"); } },
    { group: "Contact", label: "Open GitHub", hint: "new tab", run: () => window.open(profile.github, "_blank", "noopener") },
    { group: "Contact", label: "Open LinkedIn", hint: "new tab", run: () => window.open(profile.linkedin, "_blank", "noopener") },
    { group: "Tests", label: "Run the page tests", run: () => { go("tests"); statusStore.requestRun(); } },
    { group: "Tests", label: "Run the game's tests", hint: "recorded", run: () => { go("game-tests"); window.dispatchEvent(new Event("gametests:run")); } },
    { group: "Tests", label: "Sabotage: mute the contrast", run: () => { go("tests"); statusStore.toggleSabotage("contrast"); } },
    { group: "Tests", label: "Sabotage: overflow the page", run: () => { go("tests"); statusStore.toggleSabotage("overflow"); } },
    { group: "Tests", label: "Sabotage: break a nav link", run: () => { go("tests"); statusStore.toggleSabotage("nav"); } },
    { group: "Lab", label: "Open the CRT lab", hint: "three.js · loud", run: () => { window.open("/lab/crt/", "_self"); } },
  ], []);

  const filtered = items.filter((i) => (i.group + " " + i.label).toLowerCase().includes(q.toLowerCase()));

  function flash(msg: string) { setToast(msg); setTimeout(() => setToast(null), 1800); }
  const open = () => { setQ(""); setSel(0); dlg.current?.showModal(); requestAnimationFrame(() => input.current?.focus()); };
  const close = () => dlg.current?.close();

  useEffect(() => {
    let k = 0;
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement;
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing)) { e.preventDefault(); if (dlg.current?.open) close(); else open(); return; }
      // easter egg
      k = e.key === KONAMI[k] ? k + 1 : e.key === KONAMI[0] ? 1 : 0;
      if (k === KONAMI.length) { k = 0; flash("↑↑↓↓←→←→BA · loading the lab…"); setTimeout(() => window.open("/lab/crt/", "_self"), 700); }
    };
    const onOpen = () => open();
    addEventListener("keydown", onKey); addEventListener("palette:open", onOpen);
    return () => { removeEventListener("keydown", onKey); removeEventListener("palette:open", onOpen); };
  }, []);

  const choose = (i: Item) => { close(); setTimeout(i.run, 60); };

  return (
    <>
      <dialog ref={dlg} className={s.dialog} aria-label="Command palette" onClick={(e) => { if (e.target === dlg.current) close(); }}>
        <div className={s.box}>
          <div className={s.search}>
            <span aria-hidden>⌘</span>
            <input ref={input} value={q} placeholder="Jump somewhere, copy my email, break the page…" aria-label="Search commands"
              role="combobox" aria-expanded="true" aria-controls="palette-list" aria-activedescendant={filtered[sel] ? `cmd-${sel}` : undefined}
              onChange={(e) => { setQ(e.target.value); setSel(0); }}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown") { e.preventDefault(); setSel((x) => Math.min(filtered.length - 1, x + 1)); }
                if (e.key === "ArrowUp") { e.preventDefault(); setSel((x) => Math.max(0, x - 1)); }
                if (e.key === "Enter" && filtered[sel]) choose(filtered[sel]);
              }} />
            <kbd>esc</kbd>
          </div>
          <ul id="palette-list" role="listbox" className={s.list}>
            {filtered.map((it, i) => (
              <li key={it.label} id={`cmd-${i}`} role="option" aria-selected={i === sel} className={s.item}
                onMouseEnter={() => setSel(i)} onClick={() => choose(it)}>
                <span className={s.group}>{it.group}</span>
                <span className={s.label}>{it.label}</span>
                {it.hint && <span className={s.hint}>{it.hint}</span>}
              </li>
            ))}
            {!filtered.length && <li className={s.empty}>Nothing matches “{q}”. Try “tests” or “email”.</li>}
          </ul>
          <div className={s.foot}><span>↑↓ to move · ⏎ to run</span><span>psst: try the Konami code</span></div>
        </div>
      </dialog>
      {toast && <div className={s.toast} role="status">{toast}</div>}
    </>
  );
}
