"use client";

import { useEffect, useRef } from "react";
import { useTheme } from "next-themes";
import { KoiPond as Pond } from "@/lib/koi-pond";

// One buffer pixel per this many CSS pixels: the chunky pixel-art look.
const PIXEL = 2;

/**
 * A small pixel-art koi pond under the hero. Koi wander and come to eat
 * when you click (or tap) the water; tiny fish scatter from the splash.
 * Follows the site theme (night pond in dark mode), pauses off screen, and
 * shows a still frame for visitors who ask for reduced motion.
 */
export function KoiPond() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pondRef = useRef<Pond | null>(null);
  const { resolvedTheme } = useTheme();

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;

    const size = () => {
      const rect = wrap.getBoundingClientRect();
      return { w: rect.width / PIXEL, h: rect.height / PIXEL };
    };

    let pond: Pond;
    try {
      const { w, h } = size();
      pond = new Pond(canvas, w, h);
    } catch {
      return; // No canvas support: leave the empty frame.
    }
    pondRef.current = pond;
    pond.setNight(document.documentElement.classList.contains("dark"));

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = true;
    let frame = 0;
    let last = performance.now();
    let carry = 0;

    // Settle the fish into natural poses before the first frame.
    for (let i = 0; i < 90; i += 1) pond.update(1 / 60);
    pond.draw();

    const loop = (now: number) => {
      frame = requestAnimationFrame(loop);
      if (!visible || document.hidden) {
        last = now;
        return;
      }
      carry = pond.advance((now - last) / 1000, carry);
      last = now;
      pond.draw();
    };
    const start = () => {
      cancelAnimationFrame(frame);
      if (reduced.matches) {
        pond.draw();
        return;
      }
      last = performance.now();
      frame = requestAnimationFrame(loop);
    };
    start();

    const resize = new ResizeObserver(() => {
      const { w, h } = size();
      pond.resize(w, h);
      pond.draw();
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
      pondRef.current = null;
    };
  }, []);

  useEffect(() => {
    const pond = pondRef.current;
    if (!pond || (resolvedTheme !== "dark" && resolvedTheme !== "light")) return;
    pond.setNight(resolvedTheme === "dark");
    pond.draw();
  }, [resolvedTheme]);

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pond = pondRef.current;
    const canvas = canvasRef.current;
    if (!pond || !canvas) return;
    const rect = canvas.getBoundingClientRect();
    pond.feed(
      ((e.clientX - rect.left) / rect.width) * canvas.width,
      ((e.clientY - rect.top) / rect.height) * canvas.height,
    );
  };

  return (
    <section className="px-5 py-5" aria-label="Koi pond">
      <div
        ref={wrapRef}
        className="relative mx-auto aspect-[5/2] max-h-[168px] w-full max-w-[640px] overflow-hidden rounded-xl border border-border bg-[#1e5c76] dark:bg-[#07121e]"
      >
        <canvas
          ref={canvasRef}
          role="img"
          aria-label="Pixel-art koi pond. Click the water to feed the fish."
          title="Click to feed the koi"
          onPointerDown={onPointerDown}
          className="block h-full w-full cursor-pointer touch-manipulation [image-rendering:pixelated]"
        />
      </div>
    </section>
  );
}
