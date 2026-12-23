"use client";

import { useEffect, useRef } from "react";
import { WinnerScene } from "@/lib/winner-scene";

// CSS pixels per world unit: half as big again as the ring under the hero.
// On narrow screens the canvas shrinks to fit, keeping its shape.
const UNIT = 3;
const WIDTH = 140; // world units
const HEIGHT = 70;

/**
 * The decision, above the footer: facing front, the referee holds both boxers by
 * the wrist, raising blue's hand as the winner and holding red's down.
 * A still frame.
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
        aria-label="After the fight: facing front, the referee holds both boxers by the wrist, raising the blue boxer's hand as the winner and holding the red boxer's hand down."
        style={{ maxWidth: WIDTH * UNIT, aspectRatio: `${WIDTH} / ${HEIGHT}` }}
        className="block h-auto w-full"
      />
    </section>
  );
}
