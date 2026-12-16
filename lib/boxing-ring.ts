// ─────────────────────────────────────────────────────────────────────────────
// Pixel-art boxing ring.
//
// A side-on arena scene drawn into a small canvas (about one buffer pixel per
// 2 CSS px) and scaled up with `image-rendering: pixelated`. Red walks out of
// the left corner, blue out of the right; they touch gloves and box in rounds
// while the crowd reacts. No dependencies: Canvas 2D `fillRect` only, always
// on whole pixels, so every shape stays a crisp square.
// ─────────────────────────────────────────────────────────────────────────────

type RGB = readonly [number, number, number];

const STEP = 1 / 60; // fixed simulation step, seconds
const ROUND_SECONDS = 22;
const BREAK_SECONDS = 3.5;

const clamp = (v: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Small seeded PRNG so the crowd keeps its look across resizes. */
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = (min: number, max: number) => min + Math.random() * (max - min);

// ─── Palettes ────────────────────────────────────────────────────────────────

interface Theme {
  wall: RGB;
  wallLow: RGB;
  crowdDim: number; // multiplier on crowd colors, back row
  floorBack: RGB;
  floor: RGB;
  floorLit: RGB;
  apron: RGB;
  apronEdge: RGB;
  post: RGB;
  rope: RGB;
  silhouette: RGB;
  rim: RGB;
  spot: number; // spotlight strength
  boxerDim: number;
}

const LIGHT: Theme = {
  wall: [58, 64, 82],
  wallLow: [74, 80, 100],
  crowdDim: 0.92,
  floorBack: [168, 178, 192],
  floor: [196, 204, 214],
  floorLit: [222, 228, 236],
  apron: [34, 42, 66],
  apronEdge: [70, 84, 120],
  post: [210, 214, 222],
  rope: [244, 244, 248],
  silhouette: [26, 28, 38],
  rim: [70, 74, 92],
  spot: 0.06,
  boxerDim: 1,
};

const DARK: Theme = {
  wall: [10, 11, 18],
  wallLow: [16, 18, 28],
  crowdDim: 0.5,
  floorBack: [70, 78, 94],
  floor: [92, 100, 118],
  floorLit: [150, 158, 176],
  apron: [16, 20, 36],
  apronEdge: [40, 50, 82],
  post: [150, 154, 166],
  rope: [196, 198, 210],
  silhouette: [6, 7, 12],
  rim: [44, 48, 66],
  spot: 0.16,
  boxerDim: 0.92,
};

const RED: RGB = [214, 44, 44];
const RED_DARK: RGB = [150, 24, 30];
const BLUE: RGB = [44, 102, 226];
const BLUE_DARK: RGB = [24, 60, 150];

const SKINS: RGB[] = [
  [242, 204, 170],
  [222, 172, 128],
  [192, 136, 94],
  [150, 98, 62],
  [104, 68, 44],
];
const SHIRTS: RGB[] = [
  [220, 70, 60],
  [60, 120, 210],
  [240, 200, 70],
  [80, 170, 110],
  [235, 235, 240],
  [150, 90, 190],
  [240, 140, 60],
  [60, 60, 70],
  [200, 60, 120],
  [90, 190, 200],
];
const HAIR: RGB[] = [
  [30, 24, 22],
  [70, 46, 30],
  [140, 96, 54],
  [210, 180, 110],
  [120, 120, 126],
];

// ─── Entities ────────────────────────────────────────────────────────────────

interface Fan {
  x: number;
  row: number;
  skin: RGB;
  shirt: RGB;
  hair: RGB;
  phase: number;
  eager: number; // how readily this fan jumps up, 0–1
}

interface FrontFan {
  x: number;
  size: number;
  phase: number;
}

type Action = "none" | "jab" | "cross" | "uppercut" | "duck";

interface Vec {
  x: number;
  y: number;
}

interface Boxer {
  side: -1 | 1; // -1 = left (red), 1 = right (blue)
  dir: 1 | -1; // facing: +1 right, -1 left
  x: number;
  walk: number;
  moving: boolean;
  action: Action;
  actionT: number;
  landed: boolean;
  cooldown: number;
  hitT: number;
  blockT: number;
  lean: number;
  crouch: number;
  front: Vec; // hand positions in local coords (facing right)
  back: Vec;
  bob: number;
  trunks: RGB;
  trunksDark: RGB;
  skin: RGB;
  hair: RGB;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  age: number;
  color: RGB;
}

interface Flash {
  x: number;
  y: number;
  age: number;
}

type Phase = "walkout" | "touch" | "fight" | "break";

const ACTIONS: Record<Exclude<Action, "none">, { time: number; peak: number; reach: number }> = {
  jab: { time: 0.28, peak: 0.11, reach: 14 },
  cross: { time: 0.38, peak: 0.16, reach: 14 },
  uppercut: { time: 0.42, peak: 0.2, reach: 11 },
  duck: { time: 0.5, peak: 0, reach: 0 },
};

function makeBoxer(side: -1 | 1, x: number): Boxer {
  const red = side === -1;
  return {
    side,
    dir: red ? 1 : -1,
    x,
    walk: 0,
    moving: false,
    action: "none",
    actionT: 0,
    landed: false,
    cooldown: rand(0.3, 0.8),
    hitT: 0,
    blockT: 0,
    lean: 0,
    crouch: 0,
    front: { x: 6, y: -19 },
    back: { x: 4, y: -21 },
    bob: red ? 0 : Math.PI,
    trunks: red ? RED : BLUE,
    trunksDark: red ? RED_DARK : BLUE_DARK,
    skin: red ? [204, 142, 100] : [132, 86, 58],
    hair: red ? [40, 28, 22] : [22, 18, 18],
  };
}

// ─── Ring ────────────────────────────────────────────────────────────────────

export class BoxingRing {
  private ctx: CanvasRenderingContext2D;
  private w = 0;
  private h = 0;
  private time = 0;
  private theme: Theme = LIGHT;
  night = false;

  // Layout (recomputed on resize)
  private cx = 0;
  private floorY = 0;
  private ringL = 0;
  private ringR = 0;
  private crowdTop = 0;
  private rowGap = 0;

  private fans: Fan[] = [];
  private front: FrontFan[] = [];
  private red: Boxer;
  private blue: Boxer;
  private sparks: Spark[] = [];
  private flashes: Flash[] = [];
  private phase: Phase = "walkout";
  private phaseT = 0;
  private excitement = 0.3;
  private flurry = 0;
  private bell = 0;

  constructor(private canvas: HTMLCanvasElement, width: number, height: number) {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D is not available");
    this.ctx = ctx;
    this.red = makeBoxer(-1, 0);
    this.blue = makeBoxer(1, 0);
    this.resize(width, height);
    this.red.x = this.cornerX(-1);
    this.blue.x = this.cornerX(1);
    this.bell = 1;
  }

  setNight(night: boolean) {
    this.night = night;
    this.theme = night ? DARK : LIGHT;
  }

  resize(width: number, height: number) {
    width = Math.max(80, Math.round(width));
    height = Math.max(48, Math.round(height));
    if (width === this.w && height === this.h) return;
    const oldL = this.ringL;
    const oldR = this.ringR;
    this.w = width;
    this.h = height;
    this.canvas.width = width;
    this.canvas.height = height;
    this.layout();
    // Keep the boxers at the same place relative to the ring.
    if (oldR > oldL) {
      for (const b of [this.red, this.blue]) {
        const t = (b.x - oldL) / (oldR - oldL);
        b.x = this.ringL + t * (this.ringR - this.ringL);
      }
    }
  }

  private layout() {
    const { w, h } = this;
    this.cx = Math.round(w / 2);
    this.floorY = h - Math.max(12, Math.round(h * 0.17));
    const half = Math.round(Math.min(w * 0.38, h * 1.5, 120));
    this.ringL = this.cx - half;
    this.ringR = this.cx + half;
    this.crowdTop = Math.max(3, Math.round(h * 0.06));
    this.rowGap = Math.max(5, Math.round((this.floorY - 18 - this.crowdTop) / 3.2));

    // Back crowd: three rows across the full width.
    const rng = mulberry32(7);
    const pick = <T>(list: readonly T[]) => list[Math.floor(rng() * list.length)];
    this.fans = [];
    for (let row = 0; row < 3; row += 1) {
      for (let x = -2 + row * 2; x < w + 4; x += 5 + Math.floor(rng() * 2)) {
        if (rng() < 0.08) continue; // the odd empty seat
        this.fans.push({
          x,
          row,
          skin: pick(SKINS),
          shirt: pick(SHIRTS),
          hair: pick(HAIR),
          phase: rng() * Math.PI * 2,
          eager: rng(),
        });
      }
    }
    // Front row silhouettes, outside the ring.
    this.front = [];
    for (let x = 2; x < w; x += 11 + Math.floor(rng() * 5)) {
      this.front.push({ x, size: 5 + Math.floor(rng() * 2), phase: rng() * Math.PI * 2 });
    }
  }

  private cornerX(side: -1 | 1) {
    return side === -1 ? this.ringL + 9 : this.ringR - 9;
  }

  /** Visitor clicked: the crowd erupts and both fighters throw a flurry. */
  cheer() {
    this.excitement = 1;
    this.flurry = 2.2;
    for (let i = 0; i < 6; i += 1) this.addFlash();
  }

  private addFlash() {
    const fan = this.fans[Math.floor(Math.random() * this.fans.length)];
    if (!fan) return;
    this.flashes.push({ x: fan.x + 2, y: this.rowY(fan.row) + 1, age: 0 });
  }

  private rowY(row: number) {
    return this.crowdTop + row * this.rowGap;
  }

  // ─── Simulation ──────────────────────────────────────────────────────────

  update(dt: number) {
    this.time += dt;
    this.phaseT += dt;
    this.excitement = Math.max(0.15, this.excitement - dt * 0.18);
    this.flurry = Math.max(0, this.flurry - dt);
    this.bell = Math.max(0, this.bell - dt * 1.5);

    // Camera flashes, more of them when the crowd is excited.
    if (Math.random() < dt * (0.8 + this.excitement * 6)) this.addFlash();
    for (const f of this.flashes) f.age += dt;
    this.flashes = this.flashes.filter((f) => f.age < 0.14);

    for (const s of this.sparks) {
      s.age += dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 60 * dt;
    }
    this.sparks = this.sparks.filter((s) => s.age < s.life);

    const { red, blue } = this;
    const centre = (b: Boxer) => this.cx + b.side * 8;

    switch (this.phase) {
      case "walkout": {
        const a = this.walkTo(red, centre(red), dt);
        const b = this.walkTo(blue, centre(blue), dt);
        if (a && b) this.setPhase("touch");
        break;
      }
      case "touch": {
        // Touch gloves, then fight.
        for (const b of [red, blue]) {
          b.moving = false;
          this.pose(b, { x: 9, y: -17 }, { x: 4, y: -20 }, 0, 0, dt);
        }
        if (this.phaseT > 0.7) {
          this.setPhase("fight");
          this.excitement = 0.8;
          this.bell = 1;
        }
        break;
      }
      case "fight": {
        this.fight(red, blue, dt);
        this.fight(blue, red, dt);
        if (this.phaseT > ROUND_SECONDS) {
          this.setPhase("break");
          this.bell = 1;
          this.excitement = 0.7;
        }
        break;
      }
      case "break": {
        const a = this.walkTo(red, this.cornerX(-1), dt);
        const b = this.walkTo(blue, this.cornerX(1), dt);
        for (const x of [red, blue]) {
          if ((x === red ? a : b) && !x.moving) {
            x.dir = (-x.side) as 1 | -1;
            // Resting on the ropes: hands down, breathing.
            this.pose(x, { x: 3, y: -13 }, { x: 0, y: -14 }, -1, Math.sin(this.time * 3) * 0.5, dt);
          }
        }
        if (this.phaseT > BREAK_SECONDS + 1.2) {
          this.setPhase("walkout");
          this.bell = 1;
        }
        break;
      }
    }

    for (const b of [red, blue]) {
      b.hitT = Math.max(0, b.hitT - dt);
      b.blockT = Math.max(0, b.blockT - dt);
      b.bob += dt * (b.moving ? 9 : 4.5);
      if (b.moving) b.walk += dt * 10;
    }
  }

  private setPhase(phase: Phase) {
    this.phase = phase;
    this.phaseT = 0;
    for (const b of [this.red, this.blue]) {
      b.action = "none";
      b.actionT = 0;
    }
  }

  /** Walk toward x; returns true once there. */
  private walkTo(b: Boxer, x: number, dt: number): boolean {
    const dx = x - b.x;
    if (Math.abs(dx) < 0.6) {
      b.x = x;
      b.moving = false;
      return true;
    }
    b.moving = true;
    b.x += Math.sign(dx) * Math.min(Math.abs(dx), 22 * dt);
    // Face the way they walk: toward the centre going out, the corner going back.
    b.dir = (dx > 0 ? 1 : -1) as 1 | -1;
    this.pose(b, { x: 6, y: -19 }, { x: 4, y: -21 }, 0, 0, dt);
    return false;
  }

  /** Ease the hands, lean and crouch toward a target pose. */
  private pose(b: Boxer, front: Vec, back: Vec, lean: number, crouch: number, dt: number, speed = 22) {
    const k = Math.min(1, dt * speed);
    b.front.x = lerp(b.front.x, front.x, k);
    b.front.y = lerp(b.front.y, front.y, k);
    b.back.x = lerp(b.back.x, back.x, k);
    b.back.y = lerp(b.back.y, back.y, k);
    b.lean = lerp(b.lean, lean, Math.min(1, dt * 14));
    b.crouch = lerp(b.crouch, crouch, Math.min(1, dt * 14));
  }

  private fight(b: Boxer, foe: Boxer, dt: number) {
    b.dir = (foe.x > b.x ? 1 : -1) as 1 | -1;
    const gap = Math.abs(foe.x - b.x);
    const want = 15 + Math.sin(this.time * 0.9 + b.side) * 2;

    // Footwork: keep a working distance, stay inside the ropes.
    b.moving = false;
    if (b.action === "none" && b.hitT <= 0) {
      const step = 9 * dt;
      if (gap > want + 1.5) {
        b.x += b.dir * step;
        b.moving = true;
      } else if (gap < want - 1.5) {
        b.x -= b.dir * step;
        b.moving = true;
      }
    }
    b.x = clamp(b.x, this.ringL + 8, this.ringR - 8);

    // Pick the next move.
    b.cooldown -= dt * (this.flurry > 0 ? 2.4 : 1);
    if (b.action === "none" && b.cooldown <= 0 && b.hitT <= 0) {
      const r = Math.random();
      b.action = r < 0.42 ? "jab" : r < 0.66 ? "cross" : r < 0.78 ? "uppercut" : "duck";
      b.actionT = 0;
      b.landed = false;
      b.cooldown = rand(0.45, 1.1);
    }

    // Run the move.
    let front: Vec = { x: 6, y: -19 };
    let back: Vec = { x: 4, y: -21 };
    let lean = 0;
    let crouch = 0;
    if (b.action !== "none") {
      const spec = ACTIONS[b.action];
      b.actionT += dt;
      const extended = b.actionT < spec.peak + 0.07;
      switch (b.action) {
        case "jab":
          if (extended) front = { x: 14, y: -20 };
          lean = extended ? 1 : 0;
          break;
        case "cross":
          if (extended) back = { x: 14, y: -19 };
          lean = extended ? 2 : 0;
          break;
        case "uppercut":
          if (b.actionT < spec.peak - 0.08) {
            back = { x: 5, y: -13 };
            crouch = 1;
          } else if (extended) {
            back = { x: 10, y: -24 };
            lean = 1;
          }
          break;
        case "duck":
          crouch = 3;
          lean = -1;
          front = { x: 5, y: -17 };
          back = { x: 3, y: -18 };
          break;
      }
      if (spec.reach && !b.landed && b.actionT >= spec.peak) {
        b.landed = true;
        this.resolveHit(b, foe, b.action, gap <= spec.reach);
      }
      if (b.actionT >= spec.time) b.action = "none";
    }

    if (b.hitT > 0) {
      // Snapped back by a clean shot.
      front = { x: 3, y: -17 };
      back = { x: 2, y: -19 };
      lean = -2.5;
    } else if (b.blockT > 0) {
      front = { x: 5, y: -21 };
      back = { x: 4, y: -22 };
      lean = -0.5;
    }
    this.pose(b, front, back, lean, crouch, dt, b.action === "none" ? 18 : 34);
  }

  private resolveHit(att: Boxer, def: Boxer, action: Action, inRange: boolean) {
    if (!inRange) return;
    const hand = action === "jab" ? att.front : att.back;
    const hx = att.x + att.dir * hand.x;
    const hy = this.footY() + hand.y - att.crouch;
    const ducking = def.action === "duck";
    if (ducking && action !== "uppercut") return; // slipped it

    const guarded = def.action === "none" && def.hitT <= 0 && Math.random() < 0.35;
    if (guarded) {
      def.blockT = 0.18;
      this.burst(hx, hy, 3, [210, 214, 230], 20);
      return;
    }
    def.hitT = action === "jab" ? 0.22 : 0.32;
    def.action = "none";
    def.x += att.dir * (action === "jab" ? 1.5 : 3);
    this.excitement = Math.min(1, this.excitement + (action === "jab" ? 0.15 : 0.35));
    this.burst(hx, hy, action === "jab" ? 5 : 8, [255, 236, 140], 40);
    // Sweat flies off the head.
    this.burst(def.x, hy - 2, 3, [200, 230, 255], 30, att.dir);
  }

  private burst(x: number, y: number, n: number, color: RGB, speed: number, bias = 0) {
    for (let i = 0; i < n; i += 1) {
      const a = Math.random() * Math.PI * 2;
      const s = rand(0.4, 1) * speed;
      this.sparks.push({
        x,
        y,
        vx: Math.cos(a) * s + bias * speed * 0.6,
        vy: Math.sin(a) * s - speed * 0.3,
        life: rand(0.15, 0.32),
        age: 0,
        color,
      });
    }
  }

  // ─── Drawing ─────────────────────────────────────────────────────────────

  private fill(x: number, y: number, w: number, h: number, c: RGB, a = 1, dim = 1) {
    if (w <= 0 || h <= 0) return;
    this.ctx.fillStyle = `rgba(${c[0] * dim | 0},${c[1] * dim | 0},${c[2] * dim | 0},${a})`;
    this.ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  private footY() {
    return this.floorY - 2;
  }

  private drawArena() {
    const { w, theme: t } = this;
    // Wall, slightly lighter low down where the ring lights spill.
    const bands = 6;
    for (let i = 0; i < bands; i += 1) {
      const k = i / (bands - 1);
      const c: RGB = [lerp(t.wall[0], t.wallLow[0], k), lerp(t.wall[1], t.wallLow[1], k), lerp(t.wall[2], t.wallLow[2], k)];
      this.fill(0, (this.floorY * i) / bands, w, this.floorY / bands + 1, c);
    }
    // Tiered seating steps.
    for (let row = 0; row < 3; row += 1) {
      this.fill(0, this.rowY(row) + 6, w, 1, t.rim, 0.6);
    }
  }

  private drawCrowd() {
    const t = this.theme;
    const ex = this.excitement;
    for (const f of this.fans) {
      const depth = t.crowdDim + f.row * 0.06;
      const hype = ex * (0.4 + f.eager * 0.8);
      const up = hype > 0.7 && Math.sin(this.time * 9 + f.phase) > 0.2;
      const y = this.rowY(f.row) + (up ? -1 : 0) + (Math.sin(this.time * 2 + f.phase) > 0.96 ? -1 : 0);
      // Shoulders and shirt
      this.fill(f.x, y + 3, 5, 4, f.shirt, 1, depth);
      // Head
      this.fill(f.x + 1, y, 3, 3, f.skin, 1, depth);
      this.fill(f.x + 1, y, 3, 1, f.hair, 1, depth);
      // Arms up when cheering
      if (up) {
        this.fill(f.x - 1, y - 1, 1, 4, f.skin, 1, depth);
        this.fill(f.x + 5, y - 1, 1, 4, f.skin, 1, depth);
      }
    }
    for (const fl of this.flashes) {
      const a = 1 - fl.age / 0.14;
      this.fill(fl.x, fl.y, 1, 1, [255, 255, 255], a);
      this.fill(fl.x - 1, fl.y, 3, 1, [255, 255, 255], a * 0.5);
      this.fill(fl.x, fl.y - 1, 1, 3, [255, 255, 255], a * 0.5);
    }
  }

  private drawRingBack() {
    const t = this.theme;
    const { floorY, ringL, ringR } = this;
    const depth = 5;
    // Spotlight cone onto the ring.
    if (t.spot > 0) {
      const ringHalf = (ringR - ringL) / 2;
      for (let y = 0; y < floorY; y += 1) {
        const k = y / floorY;
        for (const [from, to, a] of [
          [ringHalf * 0.35, ringHalf + 10, 0.35],
          [ringHalf * 0.2, ringHalf * 0.75, 0.45],
          [ringHalf * 0.1, ringHalf * 0.4, 0.5],
        ] as const) {
          const half = lerp(from, to, k);
          this.fill(this.cx - half, y, half * 2, 1, [255, 246, 214], t.spot * a * (0.3 + k * 0.7));
        }
      }
    }
    // Back posts (smaller, higher: further away)
    const postH = Math.round((floorY - this.rowY(2)) * 0.75);
    this.drawPost(ringL + 3, floorY - depth, postH - 3, RED_DARK, 0.85);
    this.drawPost(ringR - 3, floorY - depth, postH - 3, BLUE_DARK, 0.85);
    // Back ropes
    for (let i = 1; i <= 3; i += 1) {
      const y = floorY - depth - Math.round(((postH - 3) * i) / 3.4);
      this.fill(ringL + 4, y, ringR - ringL - 7, 1, t.rope, 0.55);
    }
    // Canvas floor: back edge darker, lit in the middle.
    this.fill(ringL, floorY - depth, ringR - ringL + 1, depth, t.floorBack);
    const litHalf = Math.round((ringR - ringL) * 0.28);
    this.fill(this.cx - litHalf, floorY - depth + 1, litHalf * 2, depth - 1, t.floor);
    this.fill(this.cx - litHalf / 2, floorY - depth + 2, litHalf, depth - 2, t.floorLit, 0.8);
  }

  private drawRingFront() {
    const t = this.theme;
    const { floorY, ringL, ringR, h } = this;
    const postH = Math.round((floorY - this.rowY(2)) * 0.75);
    // Front ropes across the fighters.
    for (let i = 1; i <= 3; i += 1) {
      const y = floorY - Math.round((postH * i) / 3.4);
      this.fill(ringL + 1, y, ringR - ringL - 1, 1, t.rope, 0.85);
      // Rope ties to the posts are red on the left, blue on the right.
      this.fill(ringL + 1, y, 3, 1, RED);
      this.fill(ringR - 3, y, 3, 1, BLUE);
    }
    this.drawPost(ringL, floorY, postH, RED, 1);
    this.drawPost(ringR, floorY, postH, BLUE, 1);
    // Apron below the canvas.
    const apronH = Math.max(6, h - floorY - 3);
    this.fill(ringL - 2, floorY, ringR - ringL + 5, apronH, t.apron);
    this.fill(ringL - 2, floorY, ringR - ringL + 5, 1, t.apronEdge);
    // Corner stripes on the apron.
    this.fill(ringL - 2, floorY + 1, 4, apronH - 1, RED_DARK, 0.7);
    this.fill(ringR - 1, floorY + 1, 4, apronH - 1, BLUE_DARK, 0.7);
  }

  private drawPost(x: number, base: number, height: number, pad: RGB, dim: number) {
    const t = this.theme;
    this.fill(x - 1, base - height, 2, height, t.post, 1, dim * (this.night ? 0.9 : 1));
    this.fill(x - 2, base - height, 4, Math.max(3, Math.round(height * 0.35)), pad, 1, dim);
  }

  private drawFrontRow() {
    const t = this.theme;
    const { h } = this;
    for (const f of this.front) {
      const n = f.size;
      const hop = this.excitement > 0.75 && Math.sin(this.time * 8 + f.phase) > 0.4 ? 1 : 0;
      const headY = h - n * 2 + 1 - hop;
      // Shoulders, rounded at the top corners.
      this.fill(f.x - 2, headY + n, n + 4, h, t.silhouette);
      this.fill(f.x - 3, headY + n + 1, n + 6, h, t.silhouette);
      // Head, with the corners knocked off.
      this.fill(f.x, headY, n, n, t.silhouette);
      this.fill(f.x + 1, headY - 1, n - 2, 1, t.silhouette);
      // A sliver of rim light from the ring.
      this.fill(f.x + 1, headY - 1, n - 2, 1, t.rim, 0.9);
      this.fill(f.x - 2, headY + n, 2, 1, t.rim, 0.5);
      this.fill(f.x + n, headY + n, 2, 1, t.rim, 0.5);
      if (hop) {
        // Arms up.
        this.fill(f.x - 3, headY - 2, 1, n + 3, t.silhouette);
        this.fill(f.x + n + 2, headY - 2, 1, n + 3, t.silhouette);
      }
    }
  }

  private drawBoxer(b: Boxer) {
    const d = b.dir;
    const dim = this.theme.boxerDim;
    const foot = this.footY();
    const bob = b.moving ? 0 : Math.round(Math.sin(b.bob) * 0.6);
    const lean = Math.round(b.lean);
    const crouch = Math.round(b.crouch) + bob;
    // Local (facing right) → buffer coords.
    const X = (lx: number) => b.x + d * lx;
    const box = (lx: number, ly: number, w: number, h: number, c: RGB, a = 1) => {
      const x0 = d === 1 ? X(lx) : X(lx + w);
      this.fill(x0, foot + ly, w, h, c, a, dim);
    };

    const skin = b.skin;
    const shade: RGB = [skin[0] * 0.78, skin[1] * 0.78, skin[2] * 0.78];
    const glove = b.trunks;
    const gloveDark = b.trunksDark;

    // Shadow on the canvas.
    this.fill(b.x - 5, foot + 1, 11, 1, [0, 0, 0], 0.25);

    // Back arm and glove (behind the body).
    this.arm(-2 + lean, -18 + crouch, b.back.x + lean, b.back.y + crouch, shade, gloveDark, box);

    // Legs: a boxer's stance, stepping when moving.
    const step = b.moving ? Math.round(Math.sin(b.walk)) : 0;
    box(-4 + step, -8, 2, 8, shade);
    box(2 - step, -8, 2, 8, skin);
    box(-5 + step, -1, 3, 1, [30, 30, 36]);
    box(2 - step, -1, 3, 1, [30, 30, 36]);
    // Trunks with a white waistband.
    box(-4, -12 + crouch, 8, 5 - Math.min(crouch, 2), b.trunks);
    box(-4, -12 + crouch, 8, 1, [240, 240, 244]);
    box(-4, -8, 1, 1, b.trunksDark);
    // Torso, leaning with the punch.
    box(-3 + lean, -19 + crouch, 6, 7, skin);
    box(-3 + lean, -19 + crouch, 1, 7, shade);
    // Head
    const hx = lean + (b.hitT > 0 ? -1 : 0);
    const hy = -25 + crouch;
    box(-2 + hx, hy + 1, 5, 4, skin);
    box(-1 + hx, hy, 3, 1, skin);
    box(-2 + hx, hy, 4, 2, b.hair);
    box(-2 + hx, hy + 2, 1, 1, b.hair);
    box(2 + hx, hy + 2, 1, 1, [20, 18, 22]); // eye
    box(0 + hx, hy + 5, 2, 1, shade); // neck

    // Front arm and glove.
    this.arm(2 + lean, -18 + crouch, b.front.x + lean, b.front.y + crouch, skin, glove, box);
  }

  private arm(
    sx: number,
    sy: number,
    hx: number,
    hy: number,
    skin: RGB,
    glove: RGB,
    box: (lx: number, ly: number, w: number, h: number, c: RGB, a?: number) => void,
  ) {
    const len = Math.max(Math.abs(hx - sx), Math.abs(hy - sy));
    const steps = Math.max(1, Math.ceil(len));
    for (let i = 0; i <= steps; i += 1) {
      const t = i / steps;
      box(Math.round(lerp(sx, hx, t)) - 1, Math.round(lerp(sy, hy, t)), 2, 2, skin);
    }
    // Glove: 4×4 with a lighter knuckle line.
    const gx = Math.round(hx) - 1;
    const gy = Math.round(hy) - 2;
    box(gx, gy, 4, 4, glove);
    box(gx + 3, gy, 1, 3, [255, 255, 255], 0.25);
    box(gx, gy + 3, 4, 1, [0, 0, 0], 0.2);
  }

  private drawSparks() {
    for (const s of this.sparks) {
      this.fill(s.x, s.y, 1, 1, s.color, 1 - s.age / s.life);
    }
  }

  private drawBell() {
    if (this.bell <= 0) return;
    // A quick warm flash over the ring when the bell rings.
    this.fill(this.ringL, 0, this.ringR - this.ringL, this.floorY, [255, 230, 160], this.bell * 0.08);
  }

  draw() {
    this.ctx.clearRect(0, 0, this.w, this.h);
    this.drawArena();
    this.drawCrowd();
    this.drawRingBack();
    // Draw the fighter on the left first, so the one stepping in overlaps.
    const [a, b] = this.red.x <= this.blue.x ? [this.red, this.blue] : [this.blue, this.red];
    this.drawBoxer(a);
    this.drawBoxer(b);
    this.drawSparks();
    this.drawRingFront();
    this.drawFrontRow();
    this.drawBell();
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

  /** Jump straight into the fight (for still frames / reduced motion). */
  skipToFight() {
    this.red.x = this.cx - 8;
    this.blue.x = this.cx + 8;
    this.setPhase("fight");
  }
}
