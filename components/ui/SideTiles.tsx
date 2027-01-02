"use client";

import { useEffect, useRef } from "react";
import { useTheme } from "next-themes";

// ─────────────────────────────────────────────────────────────────────────────
// Tiles in the side margins, either side of the centre column.
//   • each cell holds a pair of quarter arcs (joining neighbours into long
//     curving paths) or a small outlined shape
//   • hovering a cell turns it a quarter and leaves a fading violet trail;
//     cells near the cursor get brighter
//   • a random tile turns on its own every so often, so touch screens and
//     still mice see some motion too
//   • the grid scrolls at half speed, fades in below the hero sky and fades
//     out towards the column
// Nothing is drawn where the margins are too narrow (phones, small tablets).
// ─────────────────────────────────────────────────────────────────────────────

const CELL = 44;
const COLUMN_HALF = 304; // half the content column, in CSS px
const FADE = 170; // px over which tiles fade in away from the column
const HOVER_RADIUS = 190;
const PARALLAX = 0.5;
const SKY_CLEAR = 300; // page y where tiles start to appear below the sky
const SKY_FADE = 220;
const HEAT_MS = 1300;
const AMBIENT_MS = 650;

type Kind = "arcs" | "square" | "circle" | "diamond" | "triangle" | "dot";

interface Tile {
  kind: Kind;
  o: number; // 0 or 1: which pair of corners the arcs curve around
  turn: number; // quarter turns applied, for shapes
  angle: number; // eased rotation still to play out (radians)
  heat: number; // 0–1 violet trail
}

function hash(x: number, y: number, s: number): number {
  let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

function kindFor(col: number, row: number): Kind {
  const r = hash(col, row, 1);
  if (r < 0.68) return "arcs";
  const shapes: Kind[] = ["square", "circle", "diamond", "triangle", "dot"];
  return shapes[Math.floor(hash(col, row, 2) * shapes.length)];
}

function smooth(t: number): number {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  return t * t * (3 - 2 * t);
}

/** Path for one tile, centred on the origin. */
function tracePath(ctx: CanvasRenderingContext2D, tile: Tile) {
  const h = CELL / 2;
  ctx.beginPath();
  switch (tile.kind) {
    case "arcs": {
      // Two quarter arcs joining edge midpoints, around opposite corners.
      if (tile.o === 0) {
        ctx.moveTo(0, -h);
        ctx.arc(-h, -h, h, 0, Math.PI / 2);
        ctx.moveTo(0, h);
        ctx.arc(h, h, h, Math.PI, Math.PI * 1.5);
      } else {
        ctx.moveTo(0, -h);
        ctx.arc(h, -h, h, Math.PI, Math.PI / 2, true);
        ctx.moveTo(0, h);
        ctx.arc(-h, h, h, 0, -Math.PI / 2, true);
      }
      break;
    }
    case "square": {
      const s = h * 0.56;
      ctx.rect(-s, -s, s * 2, s * 2);
      break;
    }
    case "circle":
      ctx.arc(0, 0, h * 0.58, 0, Math.PI * 2);
      break;
    case "diamond": {
      const s = h * 0.68;
      ctx.moveTo(0, -s);
      ctx.lineTo(s, 0);
      ctx.lineTo(0, s);
      ctx.lineTo(-s, 0);
      ctx.closePath();
      break;
    }
    case "triangle": {
      const s = h * 0.62;
      ctx.moveTo(0, -s);
      ctx.lineTo(s, s * 0.8);
      ctx.lineTo(-s, s * 0.8);
      ctx.closePath();
      break;
    }
    case "dot":
      ctx.arc(0, 0, 2, 0, Math.PI * 2);
      break;
  }
}

export function SideTiles() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme !== "light";

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ink = isDark ? "255,255,255" : "10,10,10";
    const accent = isDark ? "167,139,250" : "124,58,237"; // violet-400 / 600
    const baseAlpha = isDark ? 0.1 : 0.11;
    const hoverAlpha = isDark ? 0.16 : 0.2;

    const tiles = new Map<string, Tile>();
    const tileAt = (col: number, row: number): Tile => {
      const key = `${col},${row}`;
      let t = tiles.get(key);
      if (!t) {
        t = {
          kind: kindFor(col, row),
          o: hash(col, row, 3) < 0.5 ? 0 : 1,
          turn: Math.floor(hash(col, row, 4) * 4),
          angle: 0,
          heat: 0,
        };
        tiles.set(key, t);
      }
      return t;
    };

    let w = 0;
    let h = 0;
    let dpr = 1;
    let cx = 0;
    let cols = 0; // cells from the centre to each edge
    const mouse = { x: -9999, y: -9999, cell: "" };
    let raf = 0;
    let last = 0;

    const inMargin = (col: number) => {
      const inner = col < 0 ? -(col + 1) * CELL : col * CELL; // edge nearest centre
      return inner >= COLUMN_HALF;
    };

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      cx = w / 2;
      cols = Math.ceil(cx / CELL) + 1;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      request();
    };

    const turnTile = (col: number, row: number) => {
      const t = tileAt(col, row);
      t.o ^= 1;
      t.turn = (t.turn + 1) % 4;
      t.heat = 1;
      if (!reduced) t.angle = -Math.PI / 2;
    };

    const frame = (now: number) => {
      raf = 0;
      const dt = Math.min(50, now - (last || now));
      last = now;

      const scroll = window.scrollY;
      const offset = scroll * PARALLAX;
      const firstRow = Math.floor(offset / CELL) - 1;
      const lastRow = Math.floor((offset + h) / CELL) + 1;
      let animating = false;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.lineWidth = 1;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      for (let col = -cols; col < cols; col++) {
        if (!inMargin(col)) continue;
        const x = cx + col * CELL + CELL / 2;
        const side = smooth((Math.abs(x - cx) - COLUMN_HALF - CELL / 2) / FADE);
        if (side <= 0.01) continue;

        for (let row = firstRow; row <= lastRow; row++) {
          const y = row * CELL + CELL / 2 - offset;
          const sky = smooth((y + scroll - SKY_CLEAR) / SKY_FADE);
          const fade = side * sky;
          if (fade <= 0.01) continue;

          const t = tileAt(col, row);
          if (t.angle !== 0) {
            t.angle *= Math.pow(0.84, dt / 16.7);
            if (Math.abs(t.angle) < 0.003) t.angle = 0;
            else animating = true;
          }
          if (t.heat > 0) {
            t.heat = Math.max(0, t.heat - dt / HEAT_MS);
            animating = true;
          }

          const dx = x - mouse.x;
          const dy = y - mouse.y;
          const near = Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy) / HOVER_RADIUS);

          ctx.save();
          ctx.translate(x, y);
          const shapeTurn = t.kind === "arcs" ? 0 : (t.turn * Math.PI) / 2;
          ctx.rotate(shapeTurn + t.angle);
          tracePath(ctx, t);
          const alpha = fade * (baseAlpha + hoverAlpha * near * near);
          if (t.kind === "dot") {
            ctx.fillStyle = `rgba(${ink},${alpha * 1.6})`;
            ctx.fill();
          } else {
            ctx.strokeStyle = `rgba(${ink},${alpha})`;
            ctx.stroke();
          }
          if (t.heat > 0) {
            ctx.strokeStyle = `rgba(${accent},${fade * t.heat * 0.75})`;
            ctx.lineWidth = 1.25;
            ctx.stroke();
            ctx.lineWidth = 1;
          }
          ctx.restore();
        }
      }

      if (animating) request();
    };

    function request() {
      if (!raf) raf = requestAnimationFrame(frame);
    }

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      const col = Math.floor((e.clientX - cx) / CELL);
      const row = Math.floor((e.clientY + window.scrollY * PARALLAX) / CELL);
      const key = `${col},${row}`;
      if (key !== mouse.cell) {
        mouse.cell = key;
        if (inMargin(col)) turnTile(col, row);
      }
      request();
    };
    const onLeave = () => {
      mouse.x = mouse.y = -9999;
      mouse.cell = "";
      request();
    };

    // Ambient: now and then a random visible tile turns by itself.
    const ambient = reduced
      ? 0
      : window.setInterval(() => {
          if (document.hidden || cols === 0) return;
          const margins: number[] = [];
          for (let c = -cols; c < cols; c++) if (inMargin(c)) margins.push(c);
          if (!margins.length) return;
          const col = margins[Math.floor(Math.random() * margins.length)];
          const offset = window.scrollY * PARALLAX;
          const row =
            Math.floor(offset / CELL) + Math.floor(Math.random() * (h / CELL));
          turnTile(col, row);
          request();
        }, AMBIENT_MS);

    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("mouseleave", onLeave);

    return () => {
      cancelAnimationFrame(raf);
      window.clearInterval(ambient);
      window.removeEventListener("resize", resize);
      window.removeEventListener("scroll", request);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("mouseleave", onLeave);
    };
  }, [isDark]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 h-full w-full"
    />
  );
}
