"use client";

import { useEffect, useRef } from "react";

/**
 * Looping pixel pond for Selected Projects.
 * Drawn at a fixed grid and scaled with nearest-neighbor so it stays crisp.
 * Water, pads, lanterns, and the swimmer are all functions of time, so the
 * loop has no seam and no stored animation state.
 */

const SCENE_W = 160;
const SCENE_H = 46;
const LOOP_SECONDS = 18;

type RGB = readonly [number, number, number];

const ABYSS: RGB = [6, 28, 36];
const DEEP: RGB = [14, 38, 72];
const NAVY: RGB = [24, 56, 112];
const MID: RGB = [32, 68, 128];
const LIT: RGB = [52, 104, 168];
const SPARK: RGB = [148, 196, 232];

const PAD_EDGE: RGB = [10, 40, 28];
const PAD_SHADE: RGB = [18, 58, 42];
const PAD: RGB = [29, 76, 59];
const PAD_HI: RGB = [52, 118, 78];
const SHADOW: RGB = [8, 22, 48];

const PETAL: RGB = [214, 118, 154];
const PETAL_HI: RGB = [244, 186, 206];
const PETAL_CORE: RGB = [255, 220, 150];

const ORB_EDGE: RGB = [98, 48, 28];
const ORB: RGB = [235, 140, 79];
const ORB_HI: RGB = [235, 176, 104];
const ORB_CORE: RGB = [245, 250, 246];

const REED: RGB = [32, 104, 68];
const REED_DARK: RGB = [18, 72, 48];
const CATTAIL: RGB = [92, 58, 36];

const BIRD_BLUE: RGB = [6, 75, 153];
const BIRD_DARK: RGB = [3, 42, 102];
const BIRD_PALE: RGB = [197, 206, 214];
const BIRD_WHITE: RGB = [225, 234, 242];
const EYE: RGB = [8, 16, 32];

const INK: Record<string, RGB> = {
  W: BIRD_WHITE,
  w: BIRD_PALE,
  D: BIRD_BLUE,
  d: BIRD_DARK,
  e: EYE,
  k: ORB,
};

// Side-view swimmer. Each frame is the same size so the flip stays aligned.
const DUCK: readonly (readonly string[])[] = [
  [
    "......WWWW......",
    "....WWWWWWWW....",
    "...WWWDDDDWW....",
    "..WWDDDDDDDWk...",
    "..WWDDDeDDDDW...",
    "...WDDDDDDDDW...",
    "..dWDDDDDDDW....",
    "...dWWDDDDW.....",
    "....dd..dd......",
    "................",
  ],
  [
    "....dd.WWWW.....",
    "...d.WWWWWWWW...",
    "...WWWDDDDWW....",
    "..WWDDDDDDDWk...",
    "..WWDDDeDDDDW...",
    "...WDDDDDDDDW...",
    "..dWDDDDDDDW....",
    "...dWWDDDDW.....",
    "....dd..dd......",
    "................",
  ],
  [
    "......WWWW......",
    "....WWWWWWWW....",
    "...WWWDDDDWW....",
    ".dWWDDDDDDDWk...",
    "d.WWDDDeDDDDW...",
    "d..WDDDDDDDDW...",
    "..dWDDDDDDDW....",
    "...dWWDDDDW.....",
    "....dd..dd......",
    "...d......d.....",
  ],
  [
    "......WWWW......",
    "....WWWWWWWW....",
    "...WWWDDDDWW....",
    "..WWDDDDDDDWk...",
    "..WWDDDeDDDDW...",
    "...WDDDDDDDDW...",
    ".d.WDDDDDDDW....",
    "d...WWDDDDW.....",
    ".d..dd..dd.d....",
    "................",
  ],
];

type Pad = {
  x: number;
  y: number;
  rx: number;
  ry: number;
  notch: number;
  flower: boolean;
  phase: number;
};

type Orb = { x: number; y: number; r: number; phase: number };

const PADS: readonly Pad[] = [
  { x: 22, y: 34, rx: 11, ry: 7, notch: 0.5, flower: false, phase: 0.2 },
  { x: 44, y: 12, rx: 9, ry: 6, notch: 2.2, flower: true, phase: 1.1 },
  { x: 74, y: 9, rx: 7, ry: 5, notch: -0.7, flower: false, phase: 2.0 },
  { x: 112, y: 10, rx: 12, ry: 7, notch: 1.15, flower: true, phase: 0.55 },
  { x: 146, y: 16, rx: 8, ry: 6, notch: 2.7, flower: true, phase: 1.7 },
  { x: 108, y: 36, rx: 10, ry: 6, notch: -1.5, flower: false, phase: 2.5 },
  { x: 68, y: 38, rx: 8, ry: 5, notch: 0.85, flower: true, phase: 0.4 },
  { x: 136, y: 38, rx: 7, ry: 5, notch: 3.0, flower: false, phase: 1.35 },
  { x: 8, y: 18, rx: 7, ry: 5, notch: 1.7, flower: false, phase: 2.15 },
];

const ORBS: readonly Orb[] = [
  { x: 14, y: 24, r: 6.2, phase: 0 },
  { x: 58, y: 20, r: 3.7, phase: 1.3 },
  { x: 96, y: 7, r: 4.3, phase: 2.2 },
  { x: 128, y: 30, r: 4.6, phase: 0.6 },
  { x: 152, y: 22, r: 3.5, phase: 1.85 },
];

const BACK_REEDS: readonly { x: number; h: number; phase: number; tip: boolean }[] = [
  { x: 3, h: 16, phase: 0.2, tip: true },
  { x: 6, h: 11, phase: 1.4, tip: false },
  { x: 9, h: 14, phase: 2.3, tip: true },
  { x: 154, h: 13, phase: 0.8, tip: false },
  { x: 157, h: 17, phase: 1.9, tip: true },
];

const FRONT_REEDS: readonly { x: number; h: number; phase: number; tip: boolean }[] = [
  { x: 1, h: 9, phase: 0.5, tip: false },
  { x: 12, h: 8, phase: 2.6, tip: false },
  { x: 149, h: 10, phase: 1.1, tip: true },
  { x: 159, h: 12, phase: 0.3, tip: false },
];

function setPixel(data: Uint8ClampedArray, x: number, y: number, color: RGB) {
  if (x < 0 || y < 0 || x >= SCENE_W || y >= SCENE_H) return;
  const i = (y * SCENE_W + x) * 4;
  data[i] = color[0];
  data[i + 1] = color[1];
  data[i + 2] = color[2];
  data[i + 3] = 255;
}

function blendPixel(
  data: Uint8ClampedArray,
  x: number,
  y: number,
  color: RGB,
  amount: number,
) {
  if (x < 0 || y < 0 || x >= SCENE_W || y >= SCENE_H || amount <= 0) return;
  const i = (y * SCENE_W + x) * 4;
  const a = amount > 1 ? 1 : amount;
  data[i] = data[i] + (color[0] - data[i]) * a;
  data[i + 1] = data[i + 1] + (color[1] - data[i + 1]) * a;
  data[i + 2] = data[i + 2] + (color[2] - data[i + 2]) * a;
  data[i + 3] = 255;
}

function fillDisk(
  data: Uint8ClampedArray,
  cx: number,
  cy: number,
  r: number,
  color: RGB,
) {
  const r2 = r * r;
  const y0 = Math.max(0, Math.floor(cy - r - 1));
  const y1 = Math.min(SCENE_H - 1, Math.ceil(cy + r + 1));
  const x0 = Math.max(0, Math.floor(cx - r - 1));
  const x1 = Math.min(SCENE_W - 1, Math.ceil(cx + r + 1));
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const dx = x + 0.5 - cx;
      const dy = y + 0.5 - cy;
      if (dx * dx + dy * dy <= r2) setPixel(data, x, y, color);
    }
  }
}

function paintWater(data: Uint8ClampedArray, t: number) {
  const scroll = t * 7;
  for (let y = 0; y < SCENE_H; y++) {
    for (let x = 0; x < SCENE_W; x++) {
      const wave =
        Math.sin((x + scroll) * 0.21) * 1.35 +
        Math.sin((y * 1.8 - scroll * 0.55) * 0.33);
      const ripple = Math.sin(x * 0.47 - y * 0.22 + t * 0.9);
      let band = 2;
      const v = wave + ripple * 0.35;
      if (v > 1.55) band = 4;
      else if (v > 0.55) band = 3;
      else if (v < -1.15) band = 0;
      else if (v < -0.35) band = 1;
      if (y < 2 || y > SCENE_H - 3) band = Math.min(band, 1);
      const color = [ABYSS, DEEP, NAVY, MID, LIT][band];
      setPixel(data, x, y, color);
      if (ripple > 0.93 && (x * 3 + y * 5) % 11 === Math.floor(t * 2) % 11) {
        setPixel(data, x, y, SPARK);
      }
    }
  }
}

function paintDepth(data: Uint8ClampedArray, t: number) {
  const holes = [
    { x: 38, y: 24, rx: 9, ry: 3.2, phase: 0 },
    { x: 84, y: 22, rx: 7, ry: 2.6, phase: 1.4 },
    { x: 120, y: 26, rx: 8, ry: 2.8, phase: 2.2 },
  ];
  for (const hole of holes) {
    const cx = hole.x + Math.sin(t * 0.35 + hole.phase) * 2;
    const cy = hole.y + Math.cos(t * 0.28 + hole.phase) * 0.6;
    const y0 = Math.max(0, Math.floor(cy - hole.ry - 1));
    const y1 = Math.min(SCENE_H - 1, Math.ceil(cy + hole.ry + 1));
    const x0 = Math.max(0, Math.floor(cx - hole.rx - 1));
    const x1 = Math.min(SCENE_W - 1, Math.ceil(cx + hole.rx + 1));
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const dx = (x + 0.5 - cx) / hole.rx;
        const dy = (y + 0.5 - cy) / hole.ry;
        if (dx * dx + dy * dy <= 1) blendPixel(data, x, y, ABYSS, 0.55);
      }
    }
  }
}

function paintFish(data: Uint8ClampedArray, t: number) {
  const fish = [
    { y: 18, speed: 13, phase: 4, dir: 1 },
    { y: 27, speed: 10, phase: 70, dir: -1 },
    { y: 33, speed: 8, phase: 30, dir: 1 },
  ];
  const body: RGB = [12, 52, 108];
  const glint: RGB = [28, 86, 150];
  for (const f of fish) {
    const span = SCENE_W + 8;
    const travel = ((f.phase + t * f.speed * f.dir) % span + span) % span;
    const x = Math.round(travel - 4);
    const y = Math.round(f.y + Math.sin(t * 1.4 + f.phase) * 0.7);
    if (f.dir > 0) {
      setPixel(data, x - 1, y - 1, body);
      setPixel(data, x - 1, y + 1, body);
      setPixel(data, x, y, body);
      setPixel(data, x + 1, y, body);
      setPixel(data, x + 2, y, glint);
    } else {
      setPixel(data, x + 1, y - 1, body);
      setPixel(data, x + 1, y + 1, body);
      setPixel(data, x, y, body);
      setPixel(data, x - 1, y, body);
      setPixel(data, x - 2, y, glint);
    }
  }
}

function paintReed(
  data: Uint8ClampedArray,
  x: number,
  height: number,
  t: number,
  phase: number,
  tip: boolean,
) {
  const sway = Math.sin(t * 1.15 + phase);
  const base = SCENE_H - 1;
  for (let i = 0; i < height; i++) {
    const shift = Math.round(sway * (i / height));
    setPixel(data, x + shift, base - i, i % 2 === 0 ? REED : REED_DARK);
  }
  if (!tip) return;
  const tipX = x + Math.round(sway);
  setPixel(data, tipX, base - height, CATTAIL);
  setPixel(data, tipX, base - height - 1, CATTAIL);
}

function strokeEllipse(
  data: Uint8ClampedArray,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  color: RGB,
  alpha: number,
) {
  const steps = Math.max(12, Math.round((rx + ry) * 4));
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    blendPixel(
      data,
      Math.round(cx + Math.cos(a) * rx),
      Math.round(cy + Math.sin(a) * ry),
      color,
      alpha,
    );
  }
}

function paintRipples(data: Uint8ClampedArray, t: number, pose: Pose) {
  for (let k = 0; k < 3; k++) {
    const age = (t * 0.42 + k / 3) % 1;
    const behind = pose.facingRight ? -1 : 1;
    strokeEllipse(
      data,
      pose.x + behind * (5 + age * 8),
      pose.y + 3,
      1.6 + age * 6,
      0.8 + age * 1.8,
      SPARK,
      (1 - age) * 0.85,
    );
  }
  for (const orb of ORBS) {
    const bob = Math.sin(t * 0.8 + orb.phase) * 0.8;
    for (let k = 0; k < 2; k++) {
      const age = (t * 0.28 + orb.phase * 0.2 + k / 2) % 1;
      strokeEllipse(
        data,
        orb.x,
        orb.y + bob + orb.r * 0.3,
        orb.r * 0.4 + age * orb.r,
        0.7 + age * 1.6,
        LIT,
        (1 - age) * 0.45,
      );
    }
  }
}

function paintPad(data: Uint8ClampedArray, pad: Pad, t: number) {
  const bob = Math.sin(t * 0.85 + pad.phase) * 1.05;
  const cy = pad.y + bob;
  const y0 = Math.max(0, Math.floor(cy - pad.ry - 2));
  const y1 = Math.min(SCENE_H - 1, Math.ceil(cy + pad.ry + 2));
  const x0 = Math.max(0, Math.floor(pad.x - pad.rx - 2));
  const x1 = Math.min(SCENE_W - 1, Math.ceil(pad.x + pad.rx + 2));

  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const dx = (x + 0.5 - (pad.x + 1)) / pad.rx;
      const dy = (y + 0.5 - (cy + 1)) / pad.ry;
      if (dx * dx + dy * dy <= 1) setPixel(data, x, y, SHADOW);
    }
  }

  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const px = x + 0.5 - pad.x;
      const py = y + 0.5 - cy;
      const nx = px / pad.rx;
      const ny = py / pad.ry;
      const d = nx * nx + ny * ny;
      if (d > 1) continue;
      const ang = Math.atan2(py, px);
      let delta = Math.abs(ang - pad.notch);
      if (delta > Math.PI) delta = Math.PI * 2 - delta;
      if (delta < 0.72 && d > 0.05) continue;
      const edge = d > 0.72;
      const highlight = nx < -0.05 && ny < -0.08 && d < 0.42;
      const vein =
        Math.abs(ny * pad.ry - px * 0.12) < 0.7 && d > 0.12 && d < 0.8 && delta > 0.55;
      const color = edge ? PAD_EDGE : highlight ? PAD_HI : vein ? PAD_SHADE : PAD;
      setPixel(data, x, y, color);
    }
  }

  if (!pad.flower) return;
  const sway = Math.round(Math.sin(t * 1.25 + pad.phase));
  const fx = Math.round(pad.x + Math.cos(pad.notch + Math.PI) * pad.rx * 0.15) + sway;
  const fy = Math.round(cy + Math.sin(pad.notch + Math.PI) * pad.ry * 0.1);
  const bloom: readonly (readonly [number, number, RGB])[] = [
    [0, -2, PETAL_HI],
    [-2, -1, PETAL],
    [2, -1, PETAL_HI],
    [-1, 0, PETAL],
    [0, 0, PETAL_CORE],
    [1, 0, PETAL],
    [-2, 1, PETAL_HI],
    [2, 1, PETAL],
    [0, 2, PETAL],
  ];
  for (const [ox, oy, color] of bloom) setPixel(data, fx + ox, fy + oy, color);
}

function paintWeeds(data: Uint8ClampedArray, t: number) {
  const spots: readonly (readonly [number, number])[] = [
    [30, 20],
    [36, 17],
    [82, 18],
    [88, 22],
    [50, 30],
    [118, 24],
  ];
  for (const [x, y] of spots) {
    const bob = Math.round(Math.sin(t * 0.9 + x) * 0.6);
    setPixel(data, x, y + bob, PAD);
    setPixel(data, x + 1, y + bob, PAD_HI);
    setPixel(data, x + 2, y + 1 + bob, PAD_SHADE);
  }
}

type Pose = { x: number; y: number; facingRight: boolean; frame: number };

function characterPose(t: number): Pose {
  const u = (t % LOOP_SECONDS) / LOOP_SECONDS;
  const facingRight = u < 0.5;
  const ping = facingRight ? u * 2 : (1 - u) * 2;
  const eased = ping * ping * (3 - 2 * ping);
  return {
    x: 30 + eased * (SCENE_W - 62),
    y: 27 + Math.sin(eased * Math.PI) * 2.2 + Math.sin(t * 5) * 0.3,
    facingRight,
    frame: Math.floor(t * 6) % DUCK.length,
  };
}

function paintCharacter(data: Uint8ClampedArray, pose: Pose) {
  const sprite = DUCK[pose.frame];
  const h = sprite.length;
  const w = sprite[0].length;
  const left = Math.round(pose.x - w / 2);
  const top = Math.round(pose.y - h + 2);
  for (let row = 0; row < h; row++) {
    const line = sprite[row];
    for (let col = 0; col < w; col++) {
      const ch = line[pose.facingRight ? col : w - 1 - col];
      const color = INK[ch];
      if (!color) continue;
      setPixel(data, left + col, top + row, color);
    }
  }
  strokeEllipse(data, pose.x, pose.y + 2, 4.2, 1.1, DEEP, 0.65);
}

function orbCenter(orb: Orb, t: number) {
  return {
    x: orb.x,
    y: orb.y + Math.sin(t * 0.8 + orb.phase) * 0.85,
    r: orb.r + (Math.sin(t * 2.3 + orb.phase) > 0.65 ? 0.35 : 0),
  };
}

function paintOrb(data: Uint8ClampedArray, orb: Orb, t: number) {
  const { x, y, r } = orbCenter(orb, t);
  fillDisk(data, x, y, r + 0.7, ORB_EDGE);
  fillDisk(data, x, y, r * 0.82, ORB);
  fillDisk(data, x, y, r * 0.42, ORB_HI);
  fillDisk(data, x, y, Math.max(1.15, r * 0.2), ORB_CORE);
  const ix = Math.round(x);
  const iy = Math.round(y + r);
  setPixel(data, ix, iy + 2, ORB_HI);
  setPixel(data, ix, iy + 3, ORB);
  setPixel(data, ix, iy + 5, ORB_EDGE);
}

function renderScene(data: Uint8ClampedArray, t: number) {
  const pose = characterPose(t);
  paintWater(data, t);
  paintDepth(data, t);
  paintFish(data, t);
  for (const reed of BACK_REEDS) {
    paintReed(data, reed.x, reed.h, t, reed.phase, reed.tip);
  }
  paintRipples(data, t, pose);
  for (const pad of PADS) paintPad(data, pad, t);
  paintWeeds(data, t);
  for (const reed of FRONT_REEDS) {
    paintReed(data, reed.x, reed.h, t, reed.phase, reed.tip);
  }
  for (const orb of ORBS) paintOrb(data, orb, t);
  paintCharacter(data, pose);
}

function paintGlows(
  view: CanvasRenderingContext2D,
  t: number,
  scaleX: number,
  scaleY: number,
) {
  for (const orb of ORBS) {
    const { x, y, r } = orbCenter(orb, t);
    const pulse = 0.5 + 0.5 * Math.sin(t * 2.3 + orb.phase);
    const cx = x * scaleX;
    const cy = y * scaleY;
    const radius = r * scaleX * (2.15 + pulse * 0.45);
    const glow = view.createRadialGradient(cx, cy, r * scaleX * 0.2, cx, cy, radius);
    glow.addColorStop(0, `rgba(255, 214, 150, ${0.42 + pulse * 0.18})`);
    glow.addColorStop(0.28, `rgba(235, 140, 79, ${0.2 + pulse * 0.08})`);
    glow.addColorStop(1, "rgba(235, 120, 60, 0)");
    view.fillStyle = glow;
    view.beginPath();
    view.arc(cx, cy, radius, 0, Math.PI * 2);
    view.fill();
  }
}

export function ProjectsLiveDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const frame = canvas?.parentElement;
    if (!canvas || !frame) return;

    const buffer = document.createElement("canvas");
    buffer.width = SCENE_W;
    buffer.height = SCENE_H;
    const source = buffer.getContext("2d");
    const view = canvas.getContext("2d");
    if (!source || !view) return;

    const image = source.createImageData(SCENE_W, SCENE_H);
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let raf = 0;
    let visible = true;

    const resize = () => {
      const cssW = frame.clientWidth;
      const cssH = frame.clientHeight;
      if (cssW < 2 || cssH < 2) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const nextW = Math.round(cssW * dpr);
      const nextH = Math.round(cssH * dpr);
      if (canvas.width !== nextW || canvas.height !== nextH) {
        canvas.width = nextW;
        canvas.height = nextH;
      }
    };

    const draw = (time: number) => {
      resize();
      if (canvas.width < 2) return;
      const t = motion.matches ? 4.2 : time / 1000;
      renderScene(image.data, t);
      source.putImageData(image, 0, 0);
      view.setTransform(1, 0, 0, 1, 0, 0);
      view.imageSmoothingEnabled = false;
      view.drawImage(buffer, 0, 0, canvas.width, canvas.height);
      view.imageSmoothingEnabled = true;
      paintGlows(view, t, canvas.width / SCENE_W, canvas.height / SCENE_H);
    };

    const tick = (time: number) => {
      draw(time);
      if (!motion.matches && visible && !document.hidden) {
        raf = requestAnimationFrame(tick);
      }
    };

    const start = () => {
      cancelAnimationFrame(raf);
      if (motion.matches || !visible || document.hidden) {
        draw(4200);
        return;
      }
      raf = requestAnimationFrame(tick);
    };

    const onVisibility = () => start();
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        start();
      },
      { threshold: 0.05 },
    );
    const resizer = new ResizeObserver(() => {
      resize();
      if (motion.matches || !visible) draw(4200);
    });

    observer.observe(frame);
    resizer.observe(frame);
    motion.addEventListener("change", start);
    document.addEventListener("visibilitychange", onVisibility);
    start();

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      resizer.disconnect();
      motion.removeEventListener("change", start);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return (
    <div
      className="relative mb-8 w-full overflow-hidden bg-[#102848] sm:mb-10"
      style={{ aspectRatio: `${SCENE_W} / ${SCENE_H}` }}
      role="img"
      aria-label="Looping pixel-art pond with lily pads, a paddling character, and glowing lanterns"
    >
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" aria-hidden="true" />
    </div>
  );
}
