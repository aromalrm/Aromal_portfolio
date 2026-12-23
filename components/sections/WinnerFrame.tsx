"use client";

import { useEffect, useRef } from "react";
import { WinnerScene } from "@/lib/winner-scene";

// Same scale as the ring under the hero (CSS pixels per world unit), so the
// boxers are the same size in both places.
const UNIT = 2;
const WIDTH = 120; // world units
const HEIGHT = 70;

/**
 * The decision, above the footer: the referee raises the blue boxer's hand,
 * with the red boxer beside them. A still frame.
 */
export function WinnerFrame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let scene: WinnerScene;
    const dpr = () => Math.min(window.devicePixelRatio || 1, 2);
    try {
      scene = new WinnerScene(canvas, WIDTH, HEIGHT, UNIT * dpr());
    } catch {
      return; // No canvas support: leave it empty.
    }
    const root = document.documentElement;
    const paint = () => {
      scene.spotlight = root.classList.contains("dark");
      scene.draw();
    };
    paint();

    // Repaint when the theme changes, and sharp if the window moves to a
    // screen with another pixel density.
    const theme = new MutationObserver(paint);
    theme.observe(root, { attributes: true, attributeFilter: ["class"] });
    const onResize = () => {
      scene.resize(WIDTH, HEIGHT, UNIT * dpr());
      paint();
    };
    window.addEventListener("resize", onResize);
    return () => {
      theme.disconnect();
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return (
    <section aria-label="Winner" className="flex justify-center bg-transparent px-5 pb-14 pt-0">
      <canvas
        ref={canvasRef}
        role="img"
        aria-label="After the fight: the referee raises the blue boxer's hand as the winner, while the red boxer stands beside them with his head down."
        style={{ width: WIDTH * UNIT, height: HEIGHT * UNIT }}
        className="block"
      />
    </section>
  );
}
