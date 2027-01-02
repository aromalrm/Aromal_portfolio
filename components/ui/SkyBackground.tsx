"use client";

import { useEffect, useRef } from "react";
import { useTheme } from "next-themes";
import { kolkataHour, useWeather, type WeatherPayload } from "@/lib/use-weather";

// ─────────────────────────────────────────────────────────────────────────────
// Dotted sky behind the hero, drawn from Bengaluru's live weather and time.
//   • colour follows the local hour: night, dawn, day, dusk
//   • drifting dot clouds follow the cloud cover
//   • stars at night, a sun or moon that moves across the band with the hour
//   • rain streaks for drizzle/rain/showers, flashes for thunderstorms
// Without weather data it still draws the time-of-day scene.
// ─────────────────────────────────────────────────────────────────────────────

const CELL = 5; // px between dot centres
const DOT = 2; // dot size in px
const FPS = 24;

type RGB = [number, number, number];

interface Palette {
  dot: RGB; // cloud dots
  glow: RGB; // sun or moon
  base: number; // alpha of the faint background grid
}

const PALETTES: Record<"night" | "dawn" | "day" | "dusk", Palette> = {
  night: { dot: [74, 112, 222], glow: [214, 224, 255], base: 0.2 },
  dawn: { dot: [236, 136, 160], glow: [255, 196, 140], base: 0.18 },
  day: { dot: [104, 168, 255], glow: [255, 226, 150], base: 0.18 },
  dusk: { dot: [212, 112, 164], glow: [255, 160, 100], base: 0.18 },
};

function phaseFor(hour: number): keyof typeof PALETTES {
  if (hour >= 5.5 && hour < 7) return "dawn";
  if (hour >= 7 && hour < 17.5) return "day";
  if (hour >= 17.5 && hour < 19) return "dusk";
  return "night";
}

// ── value noise ──────────────────────────────────────────────────────────────

function hash(x: number, y: number): number {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

function smooth(t: number) {
  return t * t * (3 - 2 * t);
}

function noise(x: number, y: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const u = smooth(x - xi);
  const v = smooth(y - yi);
  const a = hash(xi, yi);
  const b = hash(xi + 1, yi);
  const c = hash(xi, yi + 1);
  const d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

function fbm(x: number, y: number): number {
  return (
    noise(x, y) * 0.55 + noise(x * 2.1, y * 2.1) * 0.3 + noise(x * 4.3, y * 4.3) * 0.15
  );
}

// ── scene ────────────────────────────────────────────────────────────────────

interface Scene {
  palette: Palette;
  cover: number; // 0–1
  kind: WeatherPayload["kind"];
  hour: number;
  isDark: boolean;
}

function buildScene(weather: WeatherPayload | null, isDark: boolean): Scene {
  const hour = kolkataHour();
  return {
    palette: PALETTES[phaseFor(hour)],
    cover: weather ? weather.cloudCover / 100 : 0.35,
    kind: weather?.kind ?? "clear",
    hour,
    isDark,
  };
}

/** Sun by day, moon by night: x moves left→right across its 12 hours,
 * in a low arc along the top of the band, clear of the hero content. */
function orbPosition(hour: number, w: number, h: number) {
  const isSun = hour >= 6 && hour < 18;
  const t = isSun ? (hour - 6) / 12 : ((hour + 6) % 24) / 12;
  const x = w * (0.08 + 0.84 * t);
  const y = h * (0.34 - 0.24 * Math.sin(Math.PI * t));
  return { x, y, isSun };
}

interface Surface {
  ctx: CanvasRenderingContext2D;
  w: number;
  h: number;
  cols: number;
  rows: number;
  cells: CanvasRenderingContext2D; // one pixel per dot
  image: ImageData;
  dots: CanvasPattern;
}

function draw(
  surf: Surface,
  s: Scene,
  time: number,
  stars: { x: number; y: number; p: number }[],
  rain: { x: number; y: number; v: number }[],
) {
  const { ctx, w, h, cols, rows, image } = surf;
  const data = image.data;
  const { palette, cover, kind, isDark } = s;
  const [r, g, b] = palette.dot;
  const [gr, gg, gb] = palette.glow;
  const strength = isDark ? 1 : 0.9;

  // Cloud threshold: more cover → more of the noise field shows.
  const fog = kind === "fog";
  const threshold = fog ? 0.15 : 0.62 - cover * 0.34;
  const drift = time * 0.00004;
  const flash = kind === "storm" && Math.sin(time * 0.0007) > 0.985 ? 0.35 : 0;

  const orb = orbPosition(s.hour, w, h);
  const orbR = Math.min(70, w * 0.08);
  const coreR = orbR * (orb.isSun ? 0.42 : 0.32);
  const haloR = orbR * 2.2;

  for (let row = 0; row < rows; row++) {
    const y = row * CELL;
    for (let col = 0; col < cols; col++) {
      const x = col * CELL;
      const n = fbm(x * 0.006 + drift, y * 0.011);
      let a = palette.base * 0.6;
      if (n > threshold) {
        a += Math.min(1, (n - threshold) * 4) * (fog ? 0.4 : 0.85);
      }
      a = Math.min(1, a + flash);

      let cr = r;
      let cg = g;
      let cb = b;

      // Sun or moon: a disc of bright dots with a soft halo.
      const dx = x - orb.x;
      const dy = y - orb.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < haloR) {
        const ga = dist < coreR ? 0.95 : Math.max(0, 1 - dist / haloR) * 0.35;
        if (ga > a) {
          a = ga;
          cr = gr;
          cg = gg;
          cb = gb;
        }
      }

      const i = (row * cols + col) * 4;
      data[i] = cr;
      data[i + 1] = cg;
      data[i + 2] = cb;
      data[i + 3] = a * strength * 255;
    }
  }

  // Scale the cell image up to full size, then keep only the dots.
  surf.cells.putImageData(image, 0, 0);
  ctx.globalCompositeOperation = "source-over";
  ctx.clearRect(0, 0, w, h);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(surf.cells.canvas, 0, 0, cols * CELL, rows * CELL);
  ctx.globalCompositeOperation = "destination-in";
  ctx.fillStyle = surf.dots;
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = "source-over";

  // Stars only show through clear patches of the night sky.
  if (!orb.isSun && kind !== "fog" && kind !== "rain" && kind !== "storm") {
    for (const star of stars) {
      const n = fbm(star.x * 0.006 + drift, star.y * 0.011);
      if (n > threshold) continue;
      const tw = 0.45 + 0.55 * Math.abs(Math.sin(time * 0.0012 + star.p));
      ctx.fillStyle = isDark
        ? `rgba(255,255,255,${tw})`
        : `rgba(40,60,120,${tw * 0.7})`;
      ctx.fillRect(star.x, star.y, 2, 2);
    }
  }

  // Rain: short vertical dot streaks falling on the grid.
  if (kind === "rain" || kind === "storm") {
    ctx.fillStyle = isDark ? "rgba(160,190,255,0.55)" : "rgba(60,100,200,0.45)";
    for (const drop of rain) {
      drop.y += drop.v;
      if (drop.y > h) {
        drop.y = -12;
        drop.x = Math.floor((Math.random() * w) / CELL) * CELL;
      }
      const yy = Math.floor(drop.y / CELL) * CELL;
      for (let i = 0; i < 3; i++) ctx.fillRect(drop.x, yy - i * CELL, DOT, DOT);
    }
  }
}

export function SkyBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const weather = useWeather();
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme !== "light";

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0;
    let h = 0;
    let stars: { x: number; y: number; p: number }[] = [];
    let rain: { x: number; y: number; v: number }[] = [];
    let scene = buildScene(weather, isDark);

    let surf: Surface | null = null;

    // Drawn at CSS-pixel size and scaled with image-rendering: pixelated,
    // so the square dots stay crisp on high-DPI screens at a quarter the cost.
    const resize = () => {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      if (!w || !h) return;
      canvas.width = w;
      canvas.height = h;

      const cols = Math.ceil(w / CELL);
      const rows = Math.ceil(h / CELL);
      const cellCanvas = document.createElement("canvas");
      cellCanvas.width = cols;
      cellCanvas.height = rows;
      const cells = cellCanvas.getContext("2d");

      const tile = document.createElement("canvas");
      tile.width = CELL;
      tile.height = CELL;
      const tileCtx = tile.getContext("2d");
      if (!cells || !tileCtx) return;
      tileCtx.fillStyle = "#000";
      tileCtx.fillRect(0, 0, DOT, DOT);
      const dots = ctx.createPattern(tile, "repeat");
      if (!dots) return;

      surf = { ctx, w, h, cols, rows, cells, image: cells.createImageData(cols, rows), dots };

      const snap = (v: number) => Math.floor(v / CELL) * CELL;
      stars = Array.from({ length: Math.round((w * h) / 16000) }, (_, i) => ({
        x: snap(hash(i, 1) * w),
        y: snap(hash(i, 2) * h * 0.8),
        p: hash(i, 3) * 10,
      }));
      rain = Array.from({ length: Math.round(w / 14) }, (_, i) => ({
        x: snap(hash(i, 4) * w),
        y: hash(i, 5) * h,
        v: 3 + hash(i, 6) * 3,
      }));
      draw(surf, scene, performance.now(), stars, rain);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    // Refresh the hour-based scene once a minute.
    const sceneTimer = window.setInterval(() => {
      scene = buildScene(weather, isDark);
      if (reduced && surf) draw(surf, scene, 0, stars, rain);
    }, 60_000);

    if (reduced) {
      return () => {
        ro.disconnect();
        window.clearInterval(sceneTimer);
      };
    }

    // Animate only while the band is on screen and the tab is visible.
    let visible = true;
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    io.observe(canvas);

    let raf = 0;
    let last = 0;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (!visible || document.hidden || now - last < 1000 / FPS) return;
      last = now;
      if (surf) draw(surf, scene, now, stars, rain);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.clearInterval(sceneTimer);
    };
  }, [weather, isDark]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-0 h-[340px] w-full sm:h-[380px]"
      style={{
        imageRendering: "pixelated",
        maskImage: "linear-gradient(to bottom, black 35%, transparent 100%)",
        WebkitMaskImage: "linear-gradient(to bottom, black 35%, transparent 100%)",
      }}
    />
  );
}
