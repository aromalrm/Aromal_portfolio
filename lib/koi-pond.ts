// ─────────────────────────────────────────────────────────────────────────────
// Pixel-art koi pond simulation.
//
// Everything is drawn into a small pixel buffer (about one buffer pixel per
// 3 CSS px) that the browser scales up with `image-rendering: pixelated`, so
// every shape stays a crisp square. No dependencies: plain Canvas 2D + an
// ImageData buffer that is filled by hand each frame.
// ─────────────────────────────────────────────────────────────────────────────

type RGB = readonly [number, number, number];
type Vec = { x: number; y: number };

const TAU = Math.PI * 2;
const STEP = 1 / 60; // fixed simulation step, seconds

const rand = (min: number, max: number) => min + Math.random() * (max - min);
const clamp = (v: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, v));
const pick = <T>(list: readonly T[]): T =>
  list[Math.floor(Math.random() * list.length)];

/** Signed shortest difference between two angles, in (-PI, PI]. */
function angleDiff(a: number, b: number): number {
  let d = (a - b) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
}

// ─── Palettes ────────────────────────────────────────────────────────────────

interface Scene {
  deep: RGB;
  shallow: RGB;
  caustic: RGB;
  shadow: RGB;
  padDark: RGB;
  pad: RGB;
  padLight: RGB;
  ripple: RGB;
  bodyDim: number; // multiplier on koi colors
}

const DAY: Scene = {
  deep: [30, 92, 118],
  shallow: [54, 128, 150],
  caustic: [126, 196, 206],
  shadow: [12, 44, 60],
  padDark: [38, 98, 52],
  pad: [62, 138, 66],
  padLight: [104, 172, 88],
  ripple: [196, 232, 238],
  bodyDim: 1,
};

const NIGHT: Scene = {
  deep: [7, 18, 30],
  shallow: [14, 34, 52],
  caustic: [40, 74, 100],
  shadow: [2, 8, 14],
  padDark: [14, 40, 28],
  pad: [24, 62, 40],
  padLight: [40, 86, 56],
  ripple: [92, 132, 160],
  bodyDim: 0.62,
};

interface KoiPalette {
  body: RGB;
  marking: RGB;
  fin: RGB;
}

const KOI_PALETTES: KoiPalette[] = [
  { body: [246, 244, 238], marking: [222, 58, 38], fin: [255, 250, 244] }, // white + red
  { body: [244, 138, 36], marking: [255, 196, 92], fin: [255, 186, 110] }, // orange
  { body: [252, 236, 214], marking: [30, 28, 32], fin: [255, 246, 232] }, // cream + black
  { body: [236, 72, 44], marking: [250, 248, 240], fin: [250, 140, 110] }, // red + white
  { body: [250, 206, 74], marking: [255, 236, 160], fin: [255, 228, 140] }, // gold
  { body: [40, 38, 44], marking: [236, 90, 40], fin: [90, 88, 96] }, // black + orange
];

// ─── Entities ────────────────────────────────────────────────────────────────

interface Marking {
  from: number; // 0 = head, 1 = tail
  to: number;
  side: -1 | 0 | 1; // 0 covers both sides
}

interface Koi {
  pos: Vec;
  heading: number;
  wander: number;
  speed: number;
  cruise: number;
  phase: number;
  length: number;
  width: number;
  spine: Vec[];
  palette: KoiPalette;
  markings: Marking[];
}

interface TinyFish {
  pos: Vec;
  vel: Vec;
}

interface School {
  target: Vec;
  drift: number;
  fish: TinyFish[];
}

interface Pad {
  x: number;
  y: number;
  r: number;
  notch: number; // angle of the notch
  bob: number;
  flower: boolean;
}

interface Ripple {
  x: number;
  y: number;
  age: number;
  life: number;
  max: number;
}

interface Food {
  x: number;
  y: number;
  age: number;
}

interface Firefly {
  x: number;
  y: number;
  phase: number;
  speed: number;
}

const SPINE = 12;

function makeKoi(w: number, h: number, scale: number): Koi {
  const length = rand(0.85, 1.15) * scale;
  const heading = rand(0, TAU);
  const pos = { x: rand(length, w - length), y: rand(length * 0.6, h - length * 0.6) };
  const seg = length / (SPINE - 1);
  const spine = Array.from({ length: SPINE }, (_, i) => ({
    x: pos.x - Math.cos(heading) * seg * i,
    y: pos.y - Math.sin(heading) * seg * i,
  }));
  const markings: Marking[] = [];
  const patches = Math.floor(rand(1, 4));
  for (let i = 0; i < patches; i += 1) {
    const from = rand(0.05, 0.7);
    markings.push({
      from,
      to: Math.min(0.95, from + rand(0.12, 0.3)),
      side: pick([-1, 0, 0, 1] as const),
    });
  }
  const cruise = rand(5, 8.5);
  return {
    pos,
    heading,
    wander: heading,
    speed: cruise,
    cruise,
    phase: rand(0, TAU),
    length,
    width: length * rand(0.15, 0.18),
    spine,
    palette: pick(KOI_PALETTES),
    markings,
  };
}

// ─── Pond ────────────────────────────────────────────────────────────────────

export class KoiPond {
  private ctx: CanvasRenderingContext2D;
  private image: ImageData;
  private data: Uint8ClampedArray;
  private w = 0;
  private h = 0;
  private time = 0;
  private scene: Scene = DAY;
  private koi: Koi[] = [];
  private schools: School[] = [];
  private pads: Pad[] = [];
  private ripples: Ripple[] = [];
  private food: Food[] = [];
  private fireflies: Firefly[] = [];
  private nextDrop = rand(2, 5);
  night = false;

  constructor(private canvas: HTMLCanvasElement, width: number, height: number) {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D is not available");
    this.ctx = ctx;
    this.image = ctx.createImageData(1, 1);
    this.data = this.image.data;
    this.resize(width, height);
    this.populate();
  }

  setNight(night: boolean) {
    this.night = night;
    this.scene = night ? NIGHT : DAY;
  }

  /** Change the buffer size, keeping everything at the same relative place. */
  resize(width: number, height: number) {
    width = Math.max(40, Math.round(width));
    height = Math.max(20, Math.round(height));
    if (width === this.w && height === this.h) return;
    const sx = this.w ? width / this.w : 1;
    const sy = this.h ? height / this.h : 1;
    for (const k of this.koi) {
      k.pos.x *= sx;
      k.pos.y *= sy;
      for (const p of k.spine) {
        p.x *= sx;
        p.y *= sy;
      }
    }
    for (const s of this.schools) {
      s.target.x *= sx;
      s.target.y *= sy;
      for (const f of s.fish) {
        f.pos.x *= sx;
        f.pos.y *= sy;
      }
    }
    for (const p of this.pads) {
      p.x *= sx;
      p.y *= sy;
    }
    this.w = width;
    this.h = height;
    this.canvas.width = width;
    this.canvas.height = height;
    this.image = this.ctx.createImageData(width, height);
    this.data = this.image.data;
  }

  private populate() {
    const { w, h } = this;
    const scale = clamp(w * 0.07, 16, 26);
    const count = clamp(Math.round((w * h) / 5200), 3, 7);
    this.koi = Array.from({ length: count }, () => makeKoi(w, h, scale));

    this.schools = Array.from({ length: w > 160 ? 2 : 1 }, () => {
      const target = { x: rand(10, w - 10), y: rand(8, h - 8) };
      return {
        target,
        drift: rand(0, TAU),
        fish: Array.from({ length: 7 }, () => ({
          pos: { x: target.x + rand(-6, 6), y: target.y + rand(-4, 4) },
          vel: { x: rand(-4, 4), y: rand(-3, 3) },
        })),
      };
    });

    // Lily pads spread along the width, hugging the top and bottom edges.
    const padCount = clamp(Math.round(w / 55), 2, 5);
    this.pads = Array.from({ length: padCount }, (_, i) => {
      const r = rand(0.06, 0.09) * h + 3;
      const top = i % 2 === 0;
      return {
        x: ((i + rand(0.25, 0.75)) / padCount) * w,
        y: top ? rand(r * 0.3, r * 0.9) : h - rand(r * 0.3, r * 0.9),
        r,
        notch: rand(0, TAU),
        bob: rand(0, TAU),
        flower: i === 1 || (padCount > 3 && i === padCount - 1),
      };
    });

    this.fireflies = Array.from({ length: clamp(Math.round(w / 40), 3, 7) }, () => ({
      x: rand(0, w),
      y: rand(0, h),
      phase: rand(0, TAU),
      speed: rand(0.6, 1.4),
    }));
  }

  /** Drop food at a point in buffer pixels; nearby koi come to eat it. */
  feed(x: number, y: number) {
    this.ripples.push({ x, y, age: 0, life: 1.6, max: 14 });
    this.food.push({ x, y, age: 0 });
    if (this.food.length > 6) this.food.shift();
    // Tiny fish scatter away from the splash.
    for (const school of this.schools) {
      for (const f of school.fish) {
        const dx = f.pos.x - x;
        const dy = f.pos.y - y;
        const d = Math.hypot(dx, dy) || 1;
        if (d < 30) {
          f.vel.x += (dx / d) * 22;
          f.vel.y += (dy / d) * 22;
        }
      }
      school.target = {
        x: clamp(school.target.x + Math.sign(school.target.x - x) * 30, 8, this.w - 8),
        y: clamp(school.target.y + Math.sign(school.target.y - y) * 12, 6, this.h - 6),
      };
    }
  }

  // ─── Simulation ──────────────────────────────────────────────────────────

  update(dt: number) {
    this.time += dt;
    const { w, h } = this;

    // Occasional raindrop / water-bug ripple.
    this.nextDrop -= dt;
    if (this.nextDrop <= 0) {
      this.nextDrop = rand(2.5, 6);
      this.ripples.push({ x: rand(4, w - 4), y: rand(4, h - 4), age: 0, life: 1.3, max: 8 });
    }
    for (const r of this.ripples) r.age += dt;
    this.ripples = this.ripples.filter((r) => r.age < r.life);
    for (const f of this.food) f.age += dt;
    this.food = this.food.filter((f) => f.age < 9);

    for (const k of this.koi) this.updateKoi(k, dt);
    for (const s of this.schools) this.updateSchool(s, dt);
    for (const f of this.fireflies) {
      f.phase += dt * f.speed;
      f.x = (f.x + Math.cos(f.phase * 0.7) * dt * 3 + w) % w;
      f.y = (f.y + Math.sin(f.phase * 0.9) * dt * 2 + h) % h;
    }
  }

  private updateKoi(k: Koi, dt: number) {
    const { w, h } = this;

    // Wander: a slowly drifting preferred direction.
    k.wander += rand(-1, 1) * 1.6 * dt;
    let desired = k.wander;
    let targetSpeed = k.cruise;

    // Food: swim to the closest pellet in range, faster.
    let best: Food | null = null;
    let bestD = 70;
    for (const f of this.food) {
      const d = Math.hypot(f.x - k.pos.x, f.y - k.pos.y);
      if (d < bestD) {
        best = f;
        bestD = d;
      }
    }
    if (best) {
      desired = Math.atan2(best.y - k.pos.y, best.x - k.pos.x);
      targetSpeed = k.cruise * 2.4;
      if (bestD < k.length * 0.2) {
        this.food = this.food.filter((f) => f !== best);
        this.ripples.push({ x: best.x, y: best.y, age: 0, life: 0.8, max: 5 });
      }
    }

    // Keep clear of the edges: steer back toward the middle.
    const margin = k.length * 0.9;
    const nearEdge =
      k.pos.x < margin || k.pos.x > w - margin || k.pos.y < margin * 0.6 || k.pos.y > h - margin * 0.6;
    if (nearEdge) {
      desired = Math.atan2(h / 2 - k.pos.y, w / 2 - k.pos.x);
      k.wander += angleDiff(desired, k.wander) * dt * 2;
    }

    // Gentle separation from other koi.
    for (const o of this.koi) {
      if (o === k) continue;
      const dx = k.pos.x - o.pos.x;
      const dy = k.pos.y - o.pos.y;
      const d = Math.hypot(dx, dy);
      if (d > 0 && d < k.length * 0.8) {
        desired += angleDiff(Math.atan2(dy, dx), desired) * 0.25;
      }
    }

    const turnRate = best ? 2.6 : nearEdge ? 1.8 : 0.9;
    k.heading += clamp(angleDiff(desired, k.heading), -1, 1) * turnRate * dt;
    k.speed += (targetSpeed - k.speed) * Math.min(1, dt * 1.5);

    // Body wave: the head sways side to side as it swims.
    k.phase += dt * (3 + k.speed * 0.45);
    const sway = Math.sin(k.phase) * 0.22;
    k.pos.x += Math.cos(k.heading + sway) * k.speed * dt;
    k.pos.y += Math.sin(k.heading + sway) * k.speed * dt;

    // Spine follows the head with a fixed segment length.
    const seg = k.length / (SPINE - 1);
    k.spine[0] = { x: k.pos.x, y: k.pos.y };
    for (let i = 1; i < SPINE; i += 1) {
      const prev = k.spine[i - 1];
      const cur = k.spine[i];
      const dx = cur.x - prev.x;
      const dy = cur.y - prev.y;
      const d = Math.hypot(dx, dy) || 1;
      cur.x = prev.x + (dx / d) * seg;
      cur.y = prev.y + (dy / d) * seg;
    }
  }

  private updateSchool(s: School, dt: number) {
    const { w, h } = this;
    s.drift += rand(-1, 1) * dt;
    s.target.x += Math.cos(s.drift) * 9 * dt;
    s.target.y += Math.sin(s.drift) * 5 * dt;
    if (s.target.x < 8 || s.target.x > w - 8 || s.target.y < 6 || s.target.y > h - 6) {
      s.drift = Math.atan2(h / 2 - s.target.y, w / 2 - s.target.x);
      s.target.x = clamp(s.target.x, 8, w - 8);
      s.target.y = clamp(s.target.y, 6, h - 6);
    }

    for (const f of s.fish) {
      let ax = (s.target.x - f.pos.x) * 1.4;
      let ay = (s.target.y - f.pos.y) * 1.4;
      for (const o of s.fish) {
        if (o === f) continue;
        const dx = f.pos.x - o.pos.x;
        const dy = f.pos.y - o.pos.y;
        const d2 = dx * dx + dy * dy;
        if (d2 > 0 && d2 < 9) {
          ax += (dx / d2) * 14;
          ay += (dy / d2) * 14;
        }
      }
      // Avoid koi heads.
      for (const k of this.koi) {
        const dx = f.pos.x - k.pos.x;
        const dy = f.pos.y - k.pos.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < 64) {
          ax += dx * 4;
          ay += dy * 4;
        }
      }
      f.vel.x += ax * dt;
      f.vel.y += ay * dt;
      const sp = Math.hypot(f.vel.x, f.vel.y);
      const max = 16;
      if (sp > max) {
        f.vel.x = (f.vel.x / sp) * max;
        f.vel.y = (f.vel.y / sp) * max;
      }
      f.vel.x *= 1 - dt * 0.8;
      f.vel.y *= 1 - dt * 0.8;
      f.pos.x += f.vel.x * dt;
      f.pos.y += f.vel.y * dt;
    }
  }

  // ─── Drawing ─────────────────────────────────────────────────────────────

  private blend(x: number, y: number, c: RGB, a = 1) {
    x = Math.floor(x);
    y = Math.floor(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 4;
    const d = this.data;
    d[i] += (c[0] - d[i]) * a;
    d[i + 1] += (c[1] - d[i + 1]) * a;
    d[i + 2] += (c[2] - d[i + 2]) * a;
  }

  private disc(cx: number, cy: number, r: number, c: RGB, a = 1) {
    const r2 = r * r;
    const x0 = Math.floor(cx - r);
    const x1 = Math.ceil(cx + r);
    const y0 = Math.floor(cy - r);
    const y1 = Math.ceil(cy + r);
    for (let y = y0; y <= y1; y += 1) {
      for (let x = x0; x <= x1; x += 1) {
        const dx = x + 0.5 - cx;
        const dy = y + 0.5 - cy;
        if (dx * dx + dy * dy <= r2) this.blend(x, y, c, a);
      }
    }
  }

  private drawWater() {
    const { w, h, data, scene } = this;
    const t = this.time;
    for (let y = 0; y < h; y += 1) {
      const v = (y / (h - 1)) * 2 - 1;
      for (let x = 0; x < w; x += 1) {
        const i = (y * w + x) * 4;
        const u = (x / (w - 1)) * 2 - 1;
        // Deeper (darker) toward the rim of the pond, lighter in the middle.
        const depth = Math.max(Math.abs(u) ** 6, Math.abs(v) ** 3);
        const n =
          Math.sin(x * 0.17 + t * 0.7) +
          Math.sin(y * 0.29 - t * 0.55 + x * 0.06) +
          Math.sin((x - y) * 0.09 + t * 0.4);
        const band = depth + n * 0.04 > 0.62 ? scene.deep : scene.shallow;
        let r = band[0];
        let g = band[1];
        let b = band[2];
        // Caustics: thin bright lines where the wave field crosses a level.
        if (Math.abs(n - 1.3) < 0.07) {
          const k = this.night ? 0.2 : 0.3;
          r += (scene.caustic[0] - r) * k;
          g += (scene.caustic[1] - g) * k;
          b += (scene.caustic[2] - b) * k;
        }
        data[i] = r;
        data[i + 1] = g;
        data[i + 2] = b;
        data[i + 3] = 255;
      }
    }
  }

  private radiusAt(k: Koi, u: number): number {
    // Rounded head, widest just behind it, tapering to the tail.
    const body = Math.sin(Math.PI * (0.18 + 0.72 * u)) * (1 - u * 0.45);
    return Math.max(0.9, k.width * 1.15 * body);
  }

  private koiColor(k: Koi, u: number, side: number): RGB {
    for (const m of k.markings) {
      if (u >= m.from && u <= m.to && (m.side === 0 || m.side === side)) {
        return k.palette.marking;
      }
    }
    return k.palette.body;
  }

  private dim(c: RGB): RGB {
    const m = this.scene.bodyDim;
    return [c[0] * m, c[1] * m, c[2] * m];
  }

  private drawKoiShadow(k: Koi) {
    const off = { x: 2, y: 3 };
    for (let i = 0; i < SPINE; i += 1) {
      const p = k.spine[i];
      this.disc(p.x + off.x, p.y + off.y, this.radiusAt(k, i / (SPINE - 1)), this.scene.shadow, 0.28);
    }
  }

  private drawKoi(k: Koi) {
    const fin = this.dim(k.palette.fin);
    const flap = Math.sin(k.phase * 1.3);

    // Pectoral fins, just behind the head.
    const fi = 2;
    const fp = k.spine[fi];
    const fdir = Math.atan2(k.spine[fi - 1].y - fp.y, k.spine[fi - 1].x - fp.x);
    const fr = this.radiusAt(k, fi / (SPINE - 1));
    for (const side of [-1, 1]) {
      const a = fdir + side * (Math.PI / 2 + 0.5 + flap * 0.25);
      this.disc(fp.x + Math.cos(a) * (fr + 1), fp.y + Math.sin(a) * (fr + 1), Math.max(1, k.width * 0.55), fin, 0.75);
    }

    // Tail fan: two short strokes splayed behind the last spine point.
    const tail = k.spine[SPINE - 1];
    const pre = k.spine[SPINE - 2];
    const tdir = Math.atan2(tail.y - pre.y, tail.x - pre.x);
    const tlen = k.length * 0.26;
    for (const side of [-1, 1]) {
      const a = tdir + side * (0.45 + flap * 0.12);
      for (let s = 0; s <= tlen; s += 0.5) {
        this.blend(tail.x + Math.cos(a) * s, tail.y + Math.sin(a) * s, fin, 0.8 - (s / tlen) * 0.35);
      }
    }

    // Body, tail end first so the head overlaps it.
    for (let i = SPINE - 1; i >= 0; i -= 1) {
      const p = k.spine[i];
      const u = i / (SPINE - 1);
      const r = this.radiusAt(k, u);
      const next = k.spine[Math.max(0, i - 1)];
      const dir = i === 0 ? k.heading : Math.atan2(next.y - p.y, next.x - p.x);
      const nx = -Math.sin(dir);
      const ny = Math.cos(dir);
      const r2 = r * r;
      for (let y = Math.floor(p.y - r); y <= Math.ceil(p.y + r); y += 1) {
        for (let x = Math.floor(p.x - r); x <= Math.ceil(p.x + r); x += 1) {
          const dx = x + 0.5 - p.x;
          const dy = y + 0.5 - p.y;
          if (dx * dx + dy * dy > r2) continue;
          const side = dx * nx + dy * ny >= 0 ? 1 : -1;
          this.blend(x, y, this.dim(this.koiColor(k, u, side)));
        }
      }
    }

    // Eyes, on bigger fish only.
    if (k.width >= 1.4) {
      const head = k.spine[1];
      const er = this.radiusAt(k, 1 / (SPINE - 1)) * 0.7;
      for (const side of [-1, 1]) {
        const a = k.heading + side * 1.1;
        this.blend(head.x + Math.cos(a) * er, head.y + Math.sin(a) * er, [24, 22, 26], 0.85);
      }
    }
  }

  private drawPad(p: Pad) {
    const s = this.scene;
    const bob = Math.sin(this.time * 0.6 + p.bob) * 0.4;
    const cy = p.y + bob;
    const r2 = p.r * p.r;
    // Shadow under the pad.
    this.disc(p.x + 1.5, cy + 2, p.r, s.shadow, 0.3);
    for (let y = Math.floor(cy - p.r); y <= Math.ceil(cy + p.r); y += 1) {
      for (let x = Math.floor(p.x - p.r); x <= Math.ceil(p.x + p.r); x += 1) {
        const dx = x + 0.5 - p.x;
        const dy = y + 0.5 - cy;
        const d2 = dx * dx + dy * dy;
        if (d2 > r2) continue;
        // Notch: a wedge cut toward the center.
        if (Math.abs(angleDiff(Math.atan2(dy, dx), p.notch)) < 0.28 && d2 > 1) continue;
        const edge = d2 > (p.r - 1) * (p.r - 1);
        const vein = Math.abs(Math.sin(Math.atan2(dy, dx) * 4)) < 0.12 && d2 < (p.r - 1.5) ** 2;
        this.blend(x, y, edge ? s.padDark : vein ? s.padLight : s.pad);
      }
    }
    if (p.flower) {
      const fx = p.x - p.r * 0.25;
      const fy = cy - p.r * 0.2;
      const petal: RGB = this.night ? [150, 110, 140] : [246, 176, 206];
      const tip: RGB = this.night ? [190, 170, 190] : [255, 236, 244];
      const core: RGB = this.night ? [170, 150, 70] : [252, 214, 72];
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1]]) {
        this.blend(fx + dx, fy + dy, petal);
      }
      this.blend(fx, fy - 2, tip);
      this.blend(fx - 2, fy - 1, tip);
      this.blend(fx + 2, fy - 1, tip);
      this.blend(fx, fy, core);
    }
  }

  private drawRipple(r: Ripple) {
    const t = r.age / r.life;
    const alpha = (1 - t) * (this.night ? 0.5 : 0.65);
    for (const ring of [1, 0.6]) {
      const rad = r.max * t * ring;
      if (rad < 0.8) continue;
      const steps = Math.max(12, Math.round(rad * 7));
      for (let i = 0; i < steps; i += 1) {
        const a = (i / steps) * TAU;
        this.blend(r.x + Math.cos(a) * rad, r.y + Math.sin(a) * rad * 0.8, this.scene.ripple, alpha * ring);
      }
    }
  }

  draw() {
    this.drawWater();

    for (const k of this.koi) this.drawKoiShadow(k);

    const tiny: RGB = this.night ? [70, 100, 120] : [178, 214, 222];
    for (const school of this.schools) {
      for (const f of school.fish) {
        const sp = Math.hypot(f.vel.x, f.vel.y) || 1;
        this.blend(f.pos.x, f.pos.y, tiny, 0.9);
        this.blend(f.pos.x - (f.vel.x / sp) * 1.2, f.pos.y - (f.vel.y / sp) * 1.2, tiny, 0.55);
      }
    }

    const pellet: RGB = [214, 168, 96];
    for (const f of this.food) this.blend(f.x, f.y, pellet, 1 - f.age / 9);

    for (const k of this.koi) this.drawKoi(k);
    for (const r of this.ripples) this.drawRipple(r);
    for (const p of this.pads) this.drawPad(p);

    if (this.night) {
      for (const f of this.fireflies) {
        const glow = (Math.sin(f.phase * 3) + 1) / 2;
        if (glow < 0.35) continue;
        this.blend(f.x, f.y, [214, 240, 130], glow);
        this.disc(f.x, f.y, 1.6, [214, 240, 130], glow * 0.18);
      }
    }

    this.ctx.putImageData(this.image, 0, 0);
  }

  /** Advance by real elapsed time using fixed steps. Returns leftover time. */
  advance(elapsed: number, carry: number): number {
    let acc = carry + Math.min(elapsed, 0.1);
    while (acc >= STEP) {
      this.update(STEP);
      acc -= STEP;
    }
    return acc;
  }
}
