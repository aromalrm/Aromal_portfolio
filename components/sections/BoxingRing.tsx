"use client";

import { useEffect, useRef } from "react";
import { BoxingRing as Ring } from "@/lib/boxing-ring";

// CSS pixels per world unit. The scene is laid out in world units and drawn
// at the screen's full resolution, so every line stays smooth.
const UNIT = 2;

/**
 * An anime-style fight night under the hero. Red and blue walk out of their
 * corners, touch gloves and box in rounds under the lights, with a referee
 * and the ringside crowd reacting; clicking gets the crowd going and the
 * fighters let their hands go. The arena is dark in both themes. Pauses off
 * screen, and shows a still frame for visitors who ask for reduced motion.
 */
export function BoxingRing() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ringRef = useRef<Ring | null>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;

    const size = () => {
      const rect = wrap.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      return { w: rect.width / UNIT, h: rect.height / UNIT, s: UNIT * dpr };
    };

    let ring: Ring;
    try {
      const { w, h, s } = size();
      ring = new Ring(canvas, w, h, s);
    } catch {
      return; // No canvas support: leave the empty frame.
    }
    ringRef.current = ring;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = true;
    let frame = 0;
    let last = performance.now();
    let carry = 0;

    const loop = (now: number) => {
      frame = requestAnimationFrame(loop);
      if (!visible || document.hidden) {
        last = now;
        return;
      }
      carry = ring.advance((now - last) / 1000, carry);
      last = now;
      ring.draw();
    };
    const start = () => {
      cancelAnimationFrame(frame);
      if (reduced.matches) {
        // Still frame: both fighters squared up in the middle of the ring.
        ring.skipToFight();
        for (let i = 0; i < 30; i += 1) ring.update(1 / 60);
        ring.draw();
        return;
      }
      last = performance.now();
      frame = requestAnimationFrame(loop);
    };
    ring.draw();
    start();

    const resize = new ResizeObserver(() => {
      const { w, h, s } = size();
      ring.resize(w, h, s);
      ring.draw();
    });
    resize.observe(wrap);

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    io.observe(wrap);

    reduced.addEventListener("change", start);

    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      io.disconnect();
      reduced.removeEventListener("change", start);
      ringRef.current = null;
    };
  }, []);


  return (
    <section className="px-5 py-5" aria-label="Boxing ring">
      <div
        ref={wrapRef}
        className="relative mx-auto aspect-[2/1] w-full max-w-[720px] overflow-hidden rounded-xl border border-border bg-[#0b0c10] sm:aspect-[3/1]"
      >
        <canvas
          ref={canvasRef}
          role="img"
          aria-label="Animated boxing match: a red and a blue boxer fight under the lights with a referee, watched by the ringside crowd. Click to get the crowd going."
          title="Click to get the crowd going"
          onPointerDown={() => ringRef.current?.cheer()}
          className="block h-full w-full cursor-pointer touch-manipulation"
        />
      </div>
    </section>
  );
}
