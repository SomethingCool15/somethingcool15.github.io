"use client";
// One of Your Ninja Chapter's real cards, running the game's own scripts (public/game-cards/js, unchanged)
// inside a frame. The frame gets its data by message, so a builder can re-render it live, and it
// reports its height back so it is always exactly as tall as the card.
import { useEffect, useId, useRef, useState } from "react";

export type GameCardKind = "technique" | "perk" | "shinobi";
// The exact heights of the example cards, so a frame never changes size when its card arrives (no layout shift).
const START_H: Record<GameCardKind, number> = { technique: 814, perk: 344, shinobi: 448 };
const WIDTH: Record<GameCardKind, number> = { technique: 460, perk: 380, shinobi: 362 };

type Props = {
  kind: GameCardKind;
  /** Card data in the game's own shape. Leave it out to show the built-in example. */
  data?: unknown;
  /** Extra globals the Shinobi card reads (PORTRAIT_URL and friends). */
  urls?: Record<string, string>;
  title: string;
};

export default function GameCard({ kind, data, urls, title }: Props) {
  const frame = useRef<HTMLIFrameElement>(null);
  const id = useId().replace(/:/g, "");
  const [h, setH] = useState(START_H[kind]);
  const [ready, setReady] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  // The card has a fixed width (as in the game); on a narrow screen the whole frame is scaled down to fit.
  // Two layout-shift traps: a hidden tab has width 0 (that is not a size to scale to, so it is ignored and the
  // frame keeps its size), and React would apply a new scale a frame late, so the observer also sets it on the
  // elements straight away, before the browser paints.
  const hRef = useRef(h);
  useEffect(() => { hRef.current = h; }, [h]);
  useEffect(() => {
    const el = box.current; if (!el) return;
    const ro = new ResizeObserver(() => {
      const w = el.clientWidth;
      if (!w) return;
      const sc = Math.min(1, w / WIDTH[kind]);
      el.style.height = `${hRef.current * sc}px`;
      if (frame.current) frame.current.style.transform = `scale(${sc})`;
      setScale(sc);
    });
    ro.observe(el); return () => ro.disconnect();
  }, [kind]);

  // the card reports its size; only listen to our own frame
  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.origin !== location.origin || e.data?.type !== "card:size" || e.data.id !== id) return;
      // a hidden frame can't measure its card; a size that small is never a real card, so keep the last one
      if (e.data.h >= 50) setH(Math.ceil(e.data.h));
    };
    addEventListener("message", onMsg);
    return () => removeEventListener("message", onMsg);
  }, [id]);

  // Pause the card's animations whenever it can't be seen (scrolled away, or in a hidden tab): the bridge holds
  // its animation frames. Without this, every card that has ever been shown keeps the CPU busy.
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = box.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: "120px" });
    io.observe(el); return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (ready) frame.current?.contentWindow?.postMessage({ type: "card:visible", visible }, location.origin);
  }, [visible, ready]);

  // send new data whenever it changes (debounced a little, like the game's builders)
  const json = data === undefined ? "" : JSON.stringify(data);
  useEffect(() => {
    if (!ready || !json) return;
    const t = setTimeout(() => {
      frame.current?.contentWindow?.postMessage({ type: "card:data", data: JSON.parse(json), urls }, location.origin);
    }, 120);
    return () => clearTimeout(t);
  }, [json, ready, urls]);

  return (
    <div ref={box} style={{ width: "100%", minWidth: 0, maxWidth: WIDTH[kind], height: h * scale, overflow: "hidden" }}>
    <iframe
      ref={frame}
      name={id}
      src={`/game-cards/${kind}.html`}
      title={title}
      loading="lazy"
      onLoad={() => setReady(true)}
      style={{ width: WIDTH[kind], height: h, border: 0, display: "block", background: "transparent", colorScheme: "dark", transform: `scale(${scale})`, transformOrigin: "0 0" }}
    />
    </div>
  );
}
