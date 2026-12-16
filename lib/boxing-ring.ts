// ─────────────────────────────────────────────────────────────────────────────
// Pixel-art boxing match, fight-night style.
//
// A side-on view of a lit ring in a dark arena: a lighting rig and haze
// overhead, ringside crowd on the left and right only, a referee, and two
// fighters — red out of the left corner, blue out of the right — who touch
// gloves and box in rounds. Drawn with Canvas 2D `fillRect` on whole pixels
// into a small buffer that the page scales up with `image-rendering:
// pixelated`, so every shape stays a crisp square. No dependencies.
// ─────────────────────────────────────────────────────────────────────────────

type RGB = readonly [number, number, number];
type Vec = { x: number; y: number };

const STEP = 1 / 60; // fixed simulation step, seconds
const ROUND_SECONDS = 24;
const BREAK_SECONDS = 4;

const clamp = (v: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const rand = (min: number, max: number) => min + Math.random() * (max - min);
const shade = (c: RGB, k: number): RGB => [c[0] * k, c[1] * k, c[2] * k];

/** Seeded PRNG so the crowd keeps its look across resizes. */
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickFrom<T>(items: T[], weights: number[]): T {
  const total = weights.reduce((s, w) => s + w, 0);
  let r = Math.random() * total;
  for (let i = 0; i < items.length; i += 1) {
    r -= weights[i];
    if (r <= 0) return items[i];
  }
  return items[items.length - 1];
}

// ─── Palette ─────────────────────────────────────────────────────────────────

const ARENA_TOP: RGB = [6, 7, 10];
const ARENA_LOW: RGB = [16, 17, 22];
const TRUSS: RGB = [44, 46, 54];
const TRUSS_LIGHT: RGB = [74, 76, 86];
const LAMP: RGB = [255, 240, 200];
const HAZE: RGB = [255, 238, 200];
const CANVAS_BACK: RGB = [150, 152, 156];
const CANVAS: RGB = [196, 196, 192];
const CANVAS_LIT: RGB = [226, 224, 216];
const APRON: RGB = [18, 20, 30];
const APRON_EDGE: RGB = [54, 58, 74];
const POST: RGB = [170, 172, 178];
const PAD_NEUTRAL: RGB = [222, 222, 226];
const ROPES: RGB[] = [
  [196, 36, 40], // top: red
  [228, 228, 232],
  [228, 228, 232],
  [40, 70, 170], // bottom: blue
];

const RED: RGB = [178, 28, 34];
const RED_DARK: RGB = [116, 16, 22];
const BLUE: RGB = [30, 70, 170];
const BLUE_DARK: RGB = [18, 42, 110];
const WHITE: RGB = [236, 236, 236];

// What people actually wear to a fight: dark and plain.
const CLOTHES: RGB[] = [
  [24, 24, 28], // black
  [24, 24, 28],
  [40, 42, 48], // charcoal
  [56, 58, 64], // grey
  [28, 34, 52], // navy
  [36, 30, 26], // dark brown
  [86, 88, 92], // light grey
  [196, 196, 200], // white shirt
  [60, 48, 40], // leather jacket
];
const SKINS: RGB[] = [
  [214, 172, 140],
  [190, 140, 104],
  [160, 110, 78],
  [118, 80, 56],
  [86, 58, 42],
];
const HAIR: RGB[] = [
  [20, 16, 14],
  [44, 30, 22],
  [80, 60, 40],
  [110, 110, 112],
];

// ─── Fighters ────────────────────────────────────────────────────────────────

type Action = "none" | "jab" | "cross" | "hook" | "body" | "uppercut" | "slip";

interface Spec {
  time: number; // total duration
  peak: number; // moment of contact
  reach: number; // centre-to-centre distance it can land at
  target: "head" | "body" | null;
}

const MOVES: Record<Exclude<Action, "none">, Spec> = {
  jab: { time: 0.26, peak: 0.1, reach: 25, target: "head" },
  cross: { time: 0.38, peak: 0.15, reach: 25, target: "head" },
  hook: { time: 0.4, peak: 0.18, reach: 19, target: "head" },
  body: { time: 0.4, peak: 0.17, reach: 21, target: "body" },
  uppercut: { time: 0.44, peak: 0.21, reach: 17, target: "head" },
  slip: { time: 0.45, peak: 0, reach: 0, target: null },
};

interface Boxer {
  side: -1 | 1; // -1 = red corner (left), 1 = blue corner (right)
  dir: 1 | -1; // facing
  x: number;
  walk: number;
  moving: boolean;
  action: Action;
  actionT: number;
  landed: boolean;
  combo: number;
  cooldown: number;
  hitT: number;
  hitHigh: boolean;
  blockT: number;
  lean: number;
  crouch: number;
  head: number; // extra head offset (snap back / slip)
  lead: Vec; // lead glove, local coords (facing right, feet at 0)
  rear: Vec;
  leadHook: boolean;
  bob: number;
  trunks: RGB;
  trunksDark: RGB;
  trim: RGB;
  skin: RGB;
  hair: RGB;
  boots: RGB;
}

const GUARD_LEAD: Vec = { x: 10, y: -40 };
const GUARD_REAR: Vec = { x: 6, y: -42 };

function makeBoxer(side: -1 | 1): Boxer {
  const red = side === -1;
  return {
    side,
    dir: red ? 1 : -1,
    x: 0,
    walk: 0,
    moving: false,
    action: "none",
    actionT: 0,
    landed: false,
    combo: 0,
    cooldown: rand(0.4, 0.9),
    hitT: 0,
    hitHigh: true,
    blockT: 0,
    lean: 0,
    crouch: 0,
    head: 0,
    lead: { ...GUARD_LEAD },
    rear: { ...GUARD_REAR },
    leadHook: false,
    bob: red ? 0 : Math.PI,
    trunks: red ? RED : BLUE,
    trunksDark: red ? RED_DARK : BLUE_DARK,
    trim: red ? WHITE : [214, 176, 70],
    skin: red ? [208, 152, 112] : [112, 74, 50],
    hair: red ? [36, 26, 20] : [16, 12, 12],
    boots: red ? WHITE : [22, 22, 26],
  };
}

interface Referee {
  x: number;
  walk: number;
  moving: boolean;
  side: -1 | 1; // which side of the fighters he hovers on
}

// ─── Scenery ─────────────────────────────────────────────────────────────────

interface Fan {
  x: number;
  row: number;
  facing: 1 | -1; // toward the ring
  skin: RGB;
  clothes: RGB;
  hair: RGB;
  bald: boolean;
  phase: number;
  eager: number;
  phone: boolean;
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

type BoxFn = (lx: number, ly: number, w: number, h: number, c: RGB, a?: number) => void;

// ─── Scene ───────────────────────────────────────────────────────────────────

export class BoxingRing {
  private ctx: CanvasRenderingContext2D;
  private w = 0;
  private h = 0;
  private time = 0;

  // Layout, recomputed on resize.
  private cx = 0;
  private floorY = 0; // front edge of the canvas
  private depth = 0; // canvas depth in pixels (back edge is higher)
  private ringL = 0;
  private ringR = 0;
  private postH = 44;
  private trussY = 0;

  private fans: Fan[] = [];
  private red = makeBoxer(-1);
  private blue = makeBoxer(1);
  private ref: Referee = { x: 0, walk: 0, moving: false, side: 1 };
  private sparks: Spark[] = [];
  private flashes: Flash[] = [];
  private phase: Phase = "walkout";
  private phaseT = 0;
  private excitement = 0.25;
  private flurry = 0;
  private bell = 0;

  constructor(private canvas: HTMLCanvasElement, width: number, height: number) {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D is not available");
    this.ctx = ctx;
    this.resize(width, height);
    this.red.x = this.cornerX(-1);
    this.blue.x = this.cornerX(1);
    this.ref.x = this.cx;
    this.bell = 1;
  }

  resize(width: number, height: number) {
    width = Math.max(120, Math.round(width));
    height = Math.max(70, Math.round(height));
    if (width === this.w && height === this.h) return;
    const oldL = this.ringL;
    const oldR = this.ringR;
    this.w = width;
    this.h = height;
    this.canvas.width = width;
    this.canvas.height = height;
    this.layout();
    if (oldR > oldL) {
      const map = (x: number) =>
        this.ringL + ((x - oldL) / (oldR - oldL)) * (this.ringR - this.ringL);
      this.red.x = map(this.red.x);
      this.blue.x = map(this.blue.x);
      this.ref.x = map(this.ref.x);
    }
  }

  private layout() {
    const { w, h } = this;
    this.cx = Math.round(w / 2);
    this.floorY = h - Math.max(11, Math.round(h * 0.15));
    this.depth = Math.max(5, Math.round(h * 0.07));
    // Leave room for ringside seats on both sides on wide frames.
    const half = Math.round(clamp(w * 0.31, 70, 130));
    this.ringL = this.cx - half;
    this.ringR = this.cx + half;
    this.trussY = Math.max(4, Math.round(h * 0.07));

    // Ringside crowd: rows of seats on the floor to the left and right of the
    // ring, front row lowest, each row further back sitting a little higher.
    const rng = mulberry32(11);
    const pick = <T>(list: readonly T[]) => list[Math.floor(rng() * list.length)];
    this.fans = [];
    const rows = 4;
    for (let row = rows - 1; row >= 0; row -= 1) {
      for (const side of [-1, 1] as const) {
        const from = side === -1 ? -4 : this.ringR + 7;
        const to = side === -1 ? this.ringL - 7 : w + 4;
        const offset = (row % 2) * 4;
        for (let x = from + offset; x < to; x += 8 + Math.floor(rng() * 3)) {
          if (rng() < 0.06) continue;
          this.fans.push({
            x,
            row,
            facing: side === -1 ? 1 : -1,
            skin: pick(SKINS),
            clothes: pick(CLOTHES),
            hair: pick(HAIR),
            bald: rng() < 0.15,
            phase: rng() * Math.PI * 2,
            eager: rng(),
            phone: rng() < 0.12,
          });
        }
      }
    }
  }

  private cornerX(side: -1 | 1) {
    return side === -1 ? this.ringL + 14 : this.ringR - 14;
  }

  private footY() {
    return this.floorY - Math.round(this.depth * 0.45);
  }

  /** Visitor clicked: the crowd erupts and both fighters let their hands go. */
  cheer() {
    this.excitement = 1;
    this.flurry = 2.4;
    for (let i = 0; i < 8; i += 1) this.addFlash();
  }

  private addFlash() {
    const fan = this.fans[Math.floor(Math.random() * this.fans.length)];
    if (!fan) return;
    this.flashes.push({ x: fan.x + 3, y: this.fanY(fan) - 4, age: 0 });
  }

  private fanY(f: Fan) {
    return this.floorY + 6 - f.row * 7;
  }

  // ─── Simulation ──────────────────────────────────────────────────────────

  update(dt: number) {
    this.time += dt;
    this.phaseT += dt;
    this.excitement = Math.max(0.15, this.excitement - dt * 0.16);
    this.flurry = Math.max(0, this.flurry - dt);
    this.bell = Math.max(0, this.bell - dt * 1.4);

    if (Math.random() < dt * (0.5 + this.excitement * 5)) this.addFlash();
    for (const f of this.flashes) f.age += dt;
    this.flashes = this.flashes.filter((f) => f.age < 0.12);
    for (const s of this.sparks) {
      s.age += dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 80 * dt;
    }
    this.sparks = this.sparks.filter((s) => s.age < s.life);

    const { red, blue } = this;
    switch (this.phase) {
      case "walkout": {
        const a = this.walkTo(red, this.cx - 14, dt);
        const b = this.walkTo(blue, this.cx + 14, dt);
        this.moveRef(this.cx, dt);
        if (a && b) this.setPhase("touch");
        break;
      }
      case "touch": {
        for (const b of [red, blue]) {
          b.moving = false;
          b.dir = (-b.side) as 1 | -1;
          this.pose(b, { x: 13, y: -34 }, GUARD_REAR, 0, 0, dt);
        }
        this.moveRef(this.cx, dt);
        if (this.phaseT > 0.9) {
          this.setPhase("fight");
          this.excitement = 0.8;
          this.bell = 1;
        }
        break;
      }
      case "fight": {
        this.fight(red, blue, dt);
        this.fight(blue, red, dt);
        // The referee hovers off one shoulder, switching sides now and then.
        if (Math.random() < dt * 0.08) this.ref.side = (-this.ref.side) as 1 | -1;
        const mid = (red.x + blue.x) / 2;
        this.moveRef(clamp(mid + this.ref.side * 34, this.ringL + 12, this.ringR - 12), dt);
        if (this.phaseT > ROUND_SECONDS) {
          this.setPhase("break");
          this.bell = 1;
          this.excitement = 0.6;
        }
        break;
      }
      case "break": {
        for (const b of [red, blue]) {
          if (this.walkTo(b, this.cornerX(b.side), dt)) {
            b.dir = (-b.side) as 1 | -1;
            // Back on the ropes, hands down, breathing hard.
            this.pose(b, { x: 6, y: -27 }, { x: 2, y: -28 }, -2, Math.sin(this.time * 3.2) * 0.6, dt);
          }
        }
        this.moveRef(this.cx, dt);
        if (this.phaseT > BREAK_SECONDS + 1.5) {
          this.setPhase("walkout");
          this.bell = 1;
        }
        break;
      }
    }

    for (const b of [red, blue]) {
      b.hitT = Math.max(0, b.hitT - dt);
      b.blockT = Math.max(0, b.blockT - dt);
      b.bob += dt * (b.moving ? 8 : 4);
      if (b.moving) b.walk += dt * 9;
    }
    if (this.ref.moving) this.ref.walk += dt * 8;
  }

  private setPhase(phase: Phase) {
    this.phase = phase;
    this.phaseT = 0;
    for (const b of [this.red, this.blue]) {
      b.action = "none";
      b.actionT = 0;
      b.combo = 0;
      b.leadHook = false;
    }
  }

  private walkTo(b: Boxer, x: number, dt: number): boolean {
    const dx = x - b.x;
    if (Math.abs(dx) < 0.6) {
      b.x = x;
      b.moving = false;
      return true;
    }
    b.moving = true;
    b.dir = (dx > 0 ? 1 : -1) as 1 | -1;
    b.x += Math.sign(dx) * Math.min(Math.abs(dx), 24 * dt);
    this.pose(b, GUARD_LEAD, GUARD_REAR, 0, 0, dt);
    return false;
  }

  private moveRef(x: number, dt: number) {
    const dx = x - this.ref.x;
    this.ref.moving = Math.abs(dx) > 1.5;
    if (this.ref.moving) this.ref.x += Math.sign(dx) * Math.min(Math.abs(dx), 26 * dt);
  }

  private pose(b: Boxer, lead: Vec, rear: Vec, lean: number, crouch: number, dt: number, speed = 20) {
    const k = Math.min(1, dt * speed);
    b.lead.x = lerp(b.lead.x, lead.x, k);
    b.lead.y = lerp(b.lead.y, lead.y, k);
    b.rear.x = lerp(b.rear.x, rear.x, k);
    b.rear.y = lerp(b.rear.y, rear.y, k);
    b.lean = lerp(b.lean, lean, Math.min(1, dt * 14));
    b.crouch = lerp(b.crouch, crouch, Math.min(1, dt * 14));
  }

  private fight(b: Boxer, foe: Boxer, dt: number) {
    b.dir = (foe.x > b.x ? 1 : -1) as 1 | -1;
    const gap = Math.abs(foe.x - b.x);
    // Each fighter's preferred range breathes in and out.
    const want = 24 + Math.sin(this.time * 0.7 + b.side * 1.7) * 4;

    b.moving = false;
    if (b.action === "none" && b.hitT <= 0) {
      const step = 11 * dt;
      if (gap > want + 1.5) {
        b.x += b.dir * step;
        b.moving = true;
      } else if (gap < want - 2.5) {
        b.x -= b.dir * step;
        b.moving = true;
      }
    }
    b.x = clamp(b.x, this.ringL + 12, this.ringR - 12);

    // Choose: combos chain quickly; otherwise wait, slip or throw.
    b.cooldown -= dt * (this.flurry > 0 ? 2.6 : 1);
    if (b.action === "none" && b.hitT <= 0 && (b.cooldown <= 0 || b.combo > 0)) {
      let next: Action;
      if (b.combo > 0) {
        next = pickFrom<Action>(["cross", "hook", "body", "jab"], [4, 3, 2, 1]);
        b.combo -= 1;
      } else {
        next = pickFrom<Action>(["jab", "cross", "hook", "body", "uppercut", "slip"], [5, 2, 1, 1, 1, 2]);
        if (next === "jab" && Math.random() < 0.45) b.combo = Math.random() < 0.4 ? 2 : 1;
      }
      b.action = next;
      b.actionT = 0;
      b.landed = false;
      b.leadHook = next === "hook";
      if (b.combo === 0) b.cooldown = rand(0.5, 1.3);
    }

    // Body mechanics for the current move.
    let lead: Vec = GUARD_LEAD;
    let rear: Vec = GUARD_REAR;
    let lean = Math.sin(b.bob) * 0.6;
    let crouch = 0;
    let head = 0;
    if (b.action !== "none") {
      const spec = MOVES[b.action];
      b.actionT += dt;
      const out = b.actionT < spec.peak + 0.06;
      const windup = b.actionT < spec.peak * 0.45;
      switch (b.action) {
        case "jab":
          if (out) lead = { x: 21, y: -41 };
          lean = out ? 1.5 : 0;
          break;
        case "cross":
          if (out) rear = { x: 21, y: -40 };
          lean = out ? 3 : 0;
          break;
        case "hook":
          if (windup) lead = { x: 6, y: -42 };
          else if (out) lead = { x: 15, y: -43 };
          lean = out ? 2 : 0;
          break;
        case "body":
          crouch = 4;
          if (out && !windup) rear = { x: 17, y: -30 };
          lean = 2;
          break;
        case "uppercut":
          if (windup) {
            rear = { x: 8, y: -28 };
            crouch = 3;
          } else if (out) {
            rear = { x: 14, y: -47 };
            lean = 1;
          }
          break;
        case "slip":
          crouch = 5;
          head = 2;
          lean = 1;
          lead = { x: 9, y: -36 };
          rear = { x: 5, y: -38 };
          break;
      }
      if (spec.target && !b.landed && b.actionT >= spec.peak) {
        b.landed = true;
        this.resolve(b, foe, b.action, spec, gap);
      }
      if (b.actionT >= spec.time) {
        b.action = "none";
        b.leadHook = false;
      }
    }

    if (b.hitT > 0) {
      if (b.hitHigh) {
        head = -3;
        lean = -3;
        lead = { x: 6, y: -36 };
        rear = { x: 4, y: -38 };
      } else {
        crouch = 3;
        lean = 1;
        lead = { x: 8, y: -34 };
        rear = { x: 6, y: -31 };
      }
    } else if (b.blockT > 0) {
      lead = { x: 9, y: -44 };
      rear = { x: 7, y: -45 };
      lean = -1;
    }
    b.head = lerp(b.head, head, Math.min(1, dt * 20));
    this.pose(b, lead, rear, lean, crouch, dt, b.action === "none" ? 16 : 34);
  }

  private resolve(att: Boxer, def: Boxer, action: Action, spec: Spec, gap: number) {
    if (gap > spec.reach) return; // short
    const hand = action === "jab" || action === "hook" ? att.lead : att.rear;
    const hx = att.x + att.dir * hand.x;
    const hy = this.footY() + hand.y + att.crouch;

    if (def.action === "slip" && spec.target === "head" && action !== "uppercut") return;
    const guarding = def.action === "none" && def.hitT <= 0;
    if (guarding && Math.random() < (spec.target === "head" ? 0.4 : 0.25)) {
      def.blockT = 0.2;
      this.burst(hx, hy, 3, [200, 200, 210], 22, 0);
      return;
    }
    const heavy = action !== "jab";
    def.hitT = heavy ? 0.34 : 0.22;
    def.hitHigh = spec.target === "head";
    def.action = "none";
    def.combo = 0;
    def.leadHook = false;
    def.x += att.dir * (heavy ? 3 : 1.5);
    this.excitement = Math.min(1, this.excitement + (heavy ? 0.3 : 0.12));
    this.burst(hx, hy, heavy ? 6 : 3, [255, 250, 230], 34, att.dir);
    if (def.hitHigh) this.burst(def.x, hy - 2, heavy ? 4 : 2, [190, 220, 255], 28, att.dir);
  }

  private burst(x: number, y: number, n: number, color: RGB, speed: number, bias: number) {
    for (let i = 0; i < n; i += 1) {
      const a = Math.random() * Math.PI * 2;
      const s = rand(0.4, 1) * speed;
      this.sparks.push({
        x,
        y,
        vx: Math.cos(a) * s + bias * speed * 0.7,
        vy: Math.sin(a) * s - speed * 0.35,
        life: rand(0.14, 0.3),
        age: 0,
        color,
      });
    }
  }

  // ─── Drawing helpers ─────────────────────────────────────────────────────

  private fill(x: number, y: number, w: number, h: number, c: RGB, a = 1) {
    if (w <= 0 || h <= 0) return;
    this.ctx.fillStyle = `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
    this.ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  /** Thick line between two points, as stacked squares. */
  private line(x0: number, y0: number, x1: number, y1: number, t: number, c: RGB, a = 1) {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    const o = Math.floor(t / 2);
    for (let i = 0; i <= n; i += 1) {
      const k = i / n;
      this.fill(Math.round(lerp(x0, x1, k)) - o, Math.round(lerp(y0, y1, k)) - o, t, t, c, a);
    }
  }

  // ─── Arena ───────────────────────────────────────────────────────────────

  private drawArena() {
    const { w, floorY } = this;
    const bands = 8;
    for (let i = 0; i < bands; i += 1) {
      const k = i / (bands - 1);
      const c: RGB = [
        lerp(ARENA_TOP[0], ARENA_LOW[0], k),
        lerp(ARENA_TOP[1], ARENA_LOW[1], k),
        lerp(ARENA_TOP[2], ARENA_LOW[2], k),
      ];
      this.fill(0, Math.floor((floorY * i) / bands), w, Math.ceil(floorY / bands) + 1, c);
    }
    this.fill(0, floorY, w, this.h - floorY, [10, 10, 14]);
  }

  private drawRig() {
    const { ringL, ringR, trussY, floorY } = this;
    const left = ringL - 10;
    const right = ringR + 10;
    const lamps: number[] = [];
    for (let x = left + 8; x <= right - 8; x += 16) lamps.push(x);

    // Light beams down onto the canvas, through a little haze.
    const top = trussY + 3;
    const bottom = floorY - this.depth;
    for (let y = top; y < bottom; y += 1) {
      const k = (y - top) / (bottom - top);
      for (const lx of lamps) {
        const x = lerp(lx, lerp(lx, this.cx, 0.55), k);
        const half = lerp(1.5, 9, k);
        this.fill(x - half, y, half * 2, 1, HAZE, 0.018 + k * 0.012);
      }
    }
    // A broad pool of light over the whole ring.
    for (let y = top; y < bottom; y += 2) {
      const k = (y - top) / (bottom - top);
      const half = lerp((right - left) * 0.3, (ringR - ringL) / 2 + 4, k);
      for (const [f, al] of [[1, 0.012], [0.75, 0.014], [0.5, 0.016]] as const) {
        this.fill(this.cx - half * f, y, half * 2 * f, 2, HAZE, al + k * al * 1.2);
      }
    }

    // The truss: two chords with a zig-zag lattice.
    this.fill(left, trussY, right - left, 1, TRUSS_LIGHT);
    this.fill(left, trussY + 3, right - left, 1, TRUSS);
    for (let x = left; x < right; x += 1) {
      const z = (x - left) % 6;
      this.fill(x, trussY + 1 + (z < 3 ? 0 : 1), 1, 1, TRUSS, 0.9);
    }
    // Rigging cables up into the dark.
    this.fill(left + 6, 0, 1, trussY, TRUSS, 0.6);
    this.fill(right - 7, 0, 1, trussY, TRUSS, 0.6);
    for (const lx of lamps) {
      this.fill(lx - 1, trussY + 4, 3, 2, [30, 30, 34]);
      this.fill(lx - 1, trussY + 6, 3, 1, LAMP);
      this.fill(lx - 2, trussY + 7, 5, 1, LAMP, 0.35);
    }
  }

  private drawCrowd() {
    const ex = this.excitement;
    for (const f of this.fans) {
      const fade = 1 - f.row * 0.17; // further rows sit in more darkness
      const hype = ex * (0.35 + f.eager * 0.85);
      const standing = hype > 0.78;
      const up = standing && Math.sin(this.time * 7 + f.phase) > 0.3;
      const baseY = this.fanY(f) - (standing ? 3 : 0);
      const fx = f.x;
      const clothes = shade(f.clothes, fade * 0.9);
      const skin = shade(f.skin, fade * 0.75);
      const hair = shade(f.hair, fade);
      // Ring light catches the side of each person that faces the ring.
      const rim = (c: RGB): RGB => shade(c, 1.35);
      const sx = (lx: number) => (f.facing === 1 ? fx + lx : fx + 7 - lx);

      // Torso and shoulders (seated, so it runs down out of view).
      this.fill(fx, baseY, 8, 12, clothes);
      this.fill(fx + 1, baseY - 1, 6, 1, clothes);
      this.fill(sx(7), baseY, 1, 12, rim(clothes), 0.8);
      // Neck and head.
      this.fill(fx + 3, baseY - 2, 2, 1, skin);
      this.fill(fx + 2, baseY - 7, 4, 5, skin);
      this.fill(fx + 1, baseY - 6, 6, 3, skin);
      if (!f.bald) {
        this.fill(fx + 2, baseY - 8, 4, 2, hair);
        this.fill(sx(1), baseY - 7, 2, 3, hair);
      }
      this.fill(sx(6), baseY - 6, 1, 3, rim(skin), 0.9);
      if (up) {
        // Arms up when something lands.
        this.fill(sx(-1), baseY - 8, 2, 8, clothes);
        this.fill(sx(-1), baseY - 10, 2, 2, skin);
        if (f.eager > 0.6) {
          this.fill(sx(8), baseY - 9, 2, 9, rim(clothes));
          this.fill(sx(8), baseY - 11, 2, 2, rim(skin));
        }
      } else if (f.phone) {
        // Filming it: a phone screen held up in front of the face.
        this.fill(sx(7), baseY - 6, 2, 3, [150, 200, 255], 0.9);
        this.fill(sx(6), baseY - 7, 4, 5, [150, 200, 255], 0.1);
      }
    }
    for (const fl of this.flashes) {
      const a = 1 - fl.age / 0.12;
      this.fill(fl.x, fl.y, 1, 1, [255, 255, 255], a);
      this.fill(fl.x - 2, fl.y, 5, 1, [255, 255, 255], a * 0.4);
      this.fill(fl.x, fl.y - 2, 1, 5, [255, 255, 255], a * 0.4);
    }
  }

  private drawPost(x: number, base: number, height: number, pad: RGB, dim = 1) {
    this.fill(x - 1, base - height, 3, height, shade(POST, dim));
    this.fill(x - 2, base - height - 1, 5, 2, shade(POST, dim * 1.1));
    // Turnbuckle pad covering the rope ties.
    const padH = Math.round(height * 0.72);
    this.fill(x - 2, base - height + 2, 5, padH, shade(pad, dim));
    this.fill(x - 2, base - height + 2, 1, padH, shade(pad, dim * 1.25));
  }

  private ropeYs(base: number) {
    return ROPES.map((_, i) => base - Math.round(this.postH * (0.88 - i * 0.22)));
  }

  private drawRingBack() {
    const { ringL, ringR, floorY, depth } = this;
    const back = floorY - depth;
    // Back posts are further away: inset and darker (neutral corners).
    this.drawPost(ringL + 4, back, this.postH - 2, PAD_NEUTRAL, 0.62);
    this.drawPost(ringR - 4, back, this.postH - 2, PAD_NEUTRAL, 0.62);
    this.ropeYs(back).forEach((y, i) =>
      this.fill(ringL + 6, y, ringR - ringL - 11, 1, shade(ROPES[i], 0.55)),
    );

    // Canvas: darker at the back edge, brightest under the lights.
    this.fill(ringL - 1, back, ringR - ringL + 3, depth, CANVAS_BACK);
    this.fill(ringL + 2, back + 1, ringR - ringL - 3, depth - 1, CANVAS);
    const lit = Math.round((ringR - ringL) * 0.32);
    this.fill(this.cx - lit, back + 1, lit * 2, depth - 1, CANVAS_LIT);
    this.fill(ringL - 1, floorY - 1, ringR - ringL + 3, 1, shade(CANVAS, 0.85));
  }

  private drawRingFront() {
    const { ringL, ringR, floorY, h } = this;
    const ys = this.ropeYs(floorY);
    ys.forEach((y, i) => {
      this.fill(ringL + 1, y, ringR - ringL - 1, 1, ROPES[i]);
      this.fill(ringL + 1, y + 1, ringR - ringL - 1, 1, shade(ROPES[i], 0.5), 0.6);
    });
    // Rope spacers (vertical straps) a third of the way along.
    for (const t of [1 / 3, 2 / 3]) {
      const x = Math.round(lerp(ringL, ringR, t));
      this.fill(x, ys[0], 1, ys[ys.length - 1] - ys[0] + 1, [200, 200, 204], 0.8);
    }
    this.drawPost(ringL, floorY, this.postH, RED);
    this.drawPost(ringR, floorY, this.postH, BLUE);

    // Apron skirt below the canvas, with a plain board panel in the middle.
    const apronH = h - floorY;
    this.fill(ringL - 3, floorY, ringR - ringL + 7, apronH, APRON);
    this.fill(ringL - 3, floorY, ringR - ringL + 7, 1, APRON_EDGE);
    const pw = Math.round((ringR - ringL) * 0.34);
    this.fill(this.cx - pw / 2, floorY + 3, pw, Math.max(2, apronH - 6), [30, 34, 50]);
    this.fill(this.cx - pw / 2, floorY + 3, pw, 1, [60, 66, 92]);
    this.fill(ringL - 3, floorY + 1, 3, apronH, RED_DARK);
    this.fill(ringR + 1, floorY + 1, 3, apronH, BLUE_DARK);
  }

  // ─── People in the ring ──────────────────────────────────────────────────

  /** Two-bone arm: shoulder → elbow → glove. Elbow bends down, or up for a hook. */
  private elbow(s: Vec, hand: Vec, up: boolean): Vec {
    const U = 8;
    const F = 8;
    const dx = hand.x - s.x;
    const dy = hand.y - s.y;
    const d = clamp(Math.hypot(dx, dy), 1, U + F - 0.01);
    const a = Math.acos(clamp((U * U + d * d - F * F) / (2 * U * d), -1, 1));
    const ang = Math.atan2(dy, dx) + (up ? -a : a);
    return { x: s.x + Math.cos(ang) * U, y: s.y + Math.sin(ang) * U };
  }

  private drawBoxer(b: Boxer) {
    const d = b.dir;
    const foot = this.footY();
    const X = (lx: number) => b.x + d * lx;
    const box: BoxFn = (lx, ly, w, h, c, a = 1) => {
      const x0 = d === 1 ? X(lx) : X(lx + w);
      this.fill(x0, foot + ly, w, h, c, a);
    };
    const seg = (x0: number, y0: number, x1: number, y1: number, t: number, c: RGB) =>
      this.line(X(x0), foot + y0, X(x1), foot + y1, t, c);

    const skin = b.skin;
    const dark = shade(skin, 0.72);
    const light = shade(skin, 1.16);
    const bob = b.moving ? 0 : Math.round(Math.sin(b.bob) * 0.7);
    const c = Math.round(b.crouch) + bob; // upper body drops by this
    const l = Math.round(b.lean); // upper body shifts forward by this
    const hd = l + Math.round(b.head);
    const step = b.moving ? Math.sin(b.walk) : 0;
    const st = Math.round(step);

    // Shadow on the canvas.
    this.fill(b.x - 10, foot + 1, 21, 1, [0, 0, 0], 0.3);

    // Rear arm, behind the body.
    const rs = { x: -2 + l, y: -36 + c };
    const rh = { x: b.rear.x + l, y: b.rear.y + c };
    const re = this.elbow(rs, rh, false);
    seg(rs.x, rs.y, re.x, re.y, 3, dark);
    seg(re.x, re.y, rh.x - 1, rh.y + 1, 3, dark);
    this.glove(box, rh, shade(b.trunks, 0.78));

    // Legs: orthodox stance, knees bent; rear leg first.
    const hipY = -21 + Math.min(c, 3);
    const kneeY = -11 + Math.round(Math.min(c, 4) / 2);
    const rf = -7 - Math.round(step * 2);
    const lf = 6 + Math.round(step * 2);
    seg(-2, hipY, -5 + st, kneeY, 4, dark);
    seg(-5 + st, kneeY, rf, -5, 3, dark);
    seg(2, hipY, 5 - st, kneeY, 4, skin);
    seg(5 - st, kneeY, lf, -5, 3, skin);
    // Socks and boots.
    for (const [fx, col] of [
      [rf, shade(b.boots, 0.8)],
      [lf, b.boots],
    ] as const) {
      box(fx - 2, -6, 4, 1, WHITE);
      box(fx - 2, -5, 5, 4, col);
      box(fx - 2, -1, 6, 1, shade(col, 0.6));
    }

    // Trunks: waistband, side stripe.
    const ty = -27 + c;
    const tl = Math.round(l / 2);
    box(-5 + tl, ty, 11, 9 - Math.min(c, 3), b.trunks);
    box(-5 + tl, ty, 11, 2, b.trim);
    box(-5 + tl, ty + 2, 1, 6, b.trunksDark);
    box(4 + tl, ty + 3, 1, 5, b.trim);

    // Torso: chest, a little definition, darker on the far side.
    const top = -38 + c;
    box(-4 + l, top, 9, 11, skin);
    box(-4 + l, top, 2, 11, dark);
    box(1 + l, top + 4, 4, 1, dark); // pec line
    box(1 + l, top + 7, 1, 1, dark); // abs
    box(3 + l, top + 7, 1, 1, dark);
    box(3 + l, top + 1, 2, 2, light); // light on the shoulder
    box(-1 + hd, top - 2, 3, 2, dark); // neck

    // Head: rounded, hair, ear, eye, brow, nose.
    const hy = top - 10;
    box(-3 + hd, hy + 1, 7, 7, skin);
    box(-2 + hd, hy, 5, 1, skin);
    box(-2 + hd, hy + 8, 5, 1, dark); // jaw
    box(-3 + hd, hy, 6, 2, b.hair);
    box(-3 + hd, hy + 2, 2, 3, b.hair);
    box(-1 + hd, hy + 4, 1, 2, dark); // ear
    box(2 + hd, hy + 4, 1, 1, [16, 14, 16]); // eye
    box(1 + hd, hy + 3, 3, 1, shade(b.hair, 1.2)); // brow
    box(4 + hd, hy + 4, 1, 2, light); // nose
    box(3 + hd, hy + 1, 1, 1, light, 0.8);

    // Lead arm, in front.
    const ls = { x: 2 + l, y: -36 + c };
    const lh = { x: b.lead.x + l, y: b.lead.y + c };
    const le = this.elbow(ls, lh, b.leadHook);
    seg(ls.x, ls.y, le.x, le.y, 3, skin);
    seg(le.x, le.y, lh.x - 1, lh.y + 1, 3, light);
    this.glove(box, lh, b.trunks);
  }

  private glove(box: BoxFn, at: Vec, color: RGB) {
    const gx = Math.round(at.x) - 3;
    const gy = Math.round(at.y) - 3;
    box(gx, gy, 6, 6, color);
    box(gx + 1, gy - 1, 4, 1, color);
    box(gx + 4, gy, 2, 2, shade(color, 1.35)); // knuckle shine
    box(gx, gy + 5, 6, 1, shade(color, 0.6));
    box(gx - 1, gy + 2, 1, 3, WHITE); // cuff
  }

  private drawReferee() {
    const r = this.ref;
    const foot = this.footY() - Math.round(this.depth * 0.35); // a step further back
    const x = Math.round(r.x);
    const step = r.moving ? Math.round(Math.sin(r.walk) * 2) : 0;
    const shirt: RGB = [214, 214, 218];
    const shirtDark: RGB = [168, 168, 176];
    const pants: RGB = [22, 22, 26];
    const skin: RGB = [196, 150, 116];
    // Legs and shoes.
    this.line(x - 2, foot - 20, x - 3 - step, foot - 2, 3, pants);
    this.line(x + 2, foot - 20, x + 3 + step, foot - 2, 3, pants);
    this.fill(x - 5 - step, foot - 2, 4, 2, [10, 10, 12]);
    this.fill(x + 2 + step, foot - 2, 4, 2, [10, 10, 12]);
    // Shirt, bow tie, arms at the sides.
    this.fill(x - 4, foot - 36, 9, 16, shirt);
    this.fill(x - 4, foot - 36, 2, 16, shirtDark);
    this.fill(x - 4, foot - 22, 9, 2, pants);
    this.fill(x - 1, foot - 35, 3, 1, [16, 16, 20]);
    this.fill(x - 6, foot - 35, 2, 11, shirtDark);
    this.fill(x + 5, foot - 35, 2, 11, shirt);
    this.fill(x - 6, foot - 24, 2, 2, skin);
    this.fill(x + 5, foot - 24, 2, 2, skin);
    // Head: short grey hair.
    this.fill(x - 3, foot - 45, 7, 8, skin);
    this.fill(x - 3, foot - 46, 7, 2, [120, 120, 124]);
    this.fill(x - 1, foot - 37, 3, 1, shade(skin, 0.75));
  }

  private drawSparks() {
    for (const s of this.sparks) this.fill(s.x, s.y, 1, 1, s.color, 1 - s.age / s.life);
  }

  draw() {
    this.ctx.clearRect(0, 0, this.w, this.h);
    this.drawArena();
    this.drawRig();
    this.drawRingBack();
    this.drawReferee();
    const [a, b] = this.red.x <= this.blue.x ? [this.red, this.blue] : [this.blue, this.red];
    this.drawBoxer(a);
    this.drawBoxer(b);
    this.drawSparks();
    this.drawRingFront();
    this.drawCrowd();
    if (this.bell > 0) {
      this.fill(this.ringL, this.trussY, this.ringR - this.ringL, this.floorY - this.trussY, LAMP, this.bell * 0.06);
    }
  }

  advance(elapsed: number, carry: number): number {
    let acc = carry + Math.min(elapsed, 0.1);
    while (acc >= STEP) {
      this.update(STEP);
      acc -= STEP;
    }
    return acc;
  }

  /** Jump straight into the fight (for a still frame). */
  skipToFight() {
    this.red.x = this.cx - 13;
    this.blue.x = this.cx + 13;
    this.ref.x = this.cx + 40;
    this.setPhase("fight");
  }
}
