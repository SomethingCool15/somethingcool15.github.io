"use client";
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

const rmQuery = "(prefers-reduced-motion: reduce)";
export function useReducedMotion() {
  return useSyncExternalStore(
    (cb) => { const m = matchMedia(rmQuery); m.addEventListener("change", cb); return () => m.removeEventListener("change", cb); },
    () => matchMedia(rmQuery).matches,
    () => false,
  );
}

/** true while the element is on screen */
export function useInView<T extends Element>(rootMargin = "0px") {
  const ref = useRef<T>(null);
  const [inView, set] = useState(false);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => set(e.isIntersecting), { rootMargin });
    io.observe(el); return () => io.disconnect();
  }, [rootMargin]);
  return [ref, inView] as const;
}

/** Sizes a canvas to its CSS box × devicePixelRatio and calls back with (ctx, w, h). */
export function useCanvasSize(ref: React.RefObject<HTMLCanvasElement | null>, onResize: (w: number, h: number) => void) {
  const cb = useRef(onResize);
  useLayoutEffect(() => { cb.current = onResize; });
  useEffect(() => {
    const c = ref.current; if (!c) return;
    const ro = new ResizeObserver(() => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      const { width, height } = c.getBoundingClientRect();
      c.width = Math.round(width * dpr); c.height = Math.round(height * dpr);
      c.getContext("2d")!.setTransform(dpr, 0, 0, dpr, 0, 0);
      cb.current(width, height);
    });
    ro.observe(c); return () => ro.disconnect();
  }, [ref]);
}

/** rAF loop that only runs while `active`. */
export function useLoop(active: boolean, tick: (t: number, dt: number) => void) {
  const cb = useRef(tick);
  useLayoutEffect(() => { cb.current = tick; });
  useEffect(() => {
    if (!active) return;
    let raf = 0, last = performance.now();
    const loop = (t: number) => { const dt = Math.min(0.05, (t - last) / 1000); last = t; cb.current(t, dt); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [active]);
}

/** Read a CSS custom property from :root (so canvases share the design tokens). */
export const cssVar = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
