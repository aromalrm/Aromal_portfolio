"use client";

import { useEffect, useRef } from "react";
import { useTheme } from "next-themes";
import { BoxingRing as Ring } from "@/lib/boxing-ring";

// Buffer pixels are 2–3 CSS px, picked so the scene is ~55–70 px tall and the
// boxers stay a readable size whatever the frame's width.
const pixelSize = (cssHeight: number) => (cssHeight >= 150 ? 3 : 2);

/**
 * A small pixel-art boxing match under the hero. Red and blue walk out of
 * their corners, touch gloves and box in rounds while the crowd reacts;
 * clicking makes the crowd erupt and the fighters throw a flurry. Follows the
 * site theme, pauses off screen, and shows a still frame for visitors who ask
 * for reduced motion.
 */
export function BoxingRing() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ringRef = useRef<Ring | null>(null);
  const { resolvedTheme } = useTheme();

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;

    const size = () => {
      const rect = wrap.getBoundingClientRect();
      const px = pixelSize(rect.height);
      return { w: rect.width / px, h: rect.height / px };
    };

    let ring: Ring;
    try {
      const { w, h } = size();
      ring = new Ring(canvas, w, h);
    } catch {
      return; // No canvas support: leave the empty frame.
    }
    ringRef.current = ring;
    ring.setNight(document.documentElement.classList.contains("dark"));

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
      const { w, h } = size();
      ring.resize(w, h);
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

  useEffect(() => {
    const ring = ringRef.current;
    if (!ring || (resolvedTheme !== "dark" && resolvedTheme !== "light")) return;
    ring.setNight(resolvedTheme === "dark");
    ring.draw();
  }, [resolvedTheme]);

  return (
    <section className="px-5 py-5" aria-label="Boxing ring">
      <div
        ref={wrapRef}
        className="relative mx-auto aspect-[5/2] max-h-[168px] w-full max-w-[640px] overflow-hidden rounded-xl border border-border bg-[#3a4052] dark:bg-[#0a0b12]"
      >
        <canvas
          ref={canvasRef}
          role="img"
          aria-label="Pixel-art boxing match: a red and a blue boxer fight in a ring surrounded by a crowd. Click to make the crowd cheer."
          title="Click to get the crowd going"
          onPointerDown={() => ringRef.current?.cheer()}
          className="block h-full w-full cursor-pointer touch-manipulation [image-rendering:pixelated]"
        />
      </div>
    </section>
  );
}
