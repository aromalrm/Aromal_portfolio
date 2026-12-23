// ─────────────────────────────────────────────────────────────────────────────
// Anime-style boxing match, fight-night setting.
//
// A side-on view of a lit ring in a dark arena: a lighting rig with light
// shafts and drifting dust overhead, the ringside crowd in silhouette on the
// left and right, a referee, and two fighters — red out of the left corner,
// blue out of the right — who touch gloves and box in rounds.
//
// Everything is drawn as smooth vector shapes with Canvas 2D at the screen's
// full resolution, in a cel-shaded cartoon look: bold ink outlines, flat base
// colours with one hard-edged shadow tone, glossy highlights, motion smears on
// punches, and impact bursts with focus lines and a little camera shake on
// heavy shots. The scene is laid out in world units (about two CSS pixels
// each) and scaled up when drawn. No dependencies.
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
const mix = (a: RGB, b: RGB, t: number): RGB => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
  lerp(a[2], b[2], t),
];
const rgba = (c: RGB, a = 1) =>
  `rgba(${Math.round(clamp(c[0], 0, 255))},${Math.round(clamp(c[1], 0, 255))},${Math.round(clamp(c[2], 0, 255))},${a})`;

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

const INK = "#0c0a10"; // outline colour
const OUT = 0.75; // outline width, world units

const ARENA_TOP: RGB = [5, 6, 10];
const ARENA_LOW: RGB = [18, 18, 26];
const TRUSS: RGB = [46, 48, 58];
const LAMP: RGB = [255, 240, 205];
const LIGHT: RGB = [255, 232, 190]; // warm key light from the rig
const CANVAS_BACK: RGB = [132, 134, 142];
const CANVAS: RGB = [196, 196, 194];
const APRON: RGB = [16, 18, 28];
const POST: RGB = [176, 178, 186];
const PAD_NEUTRAL: RGB = [222, 222, 228];
const ROPES: RGB[] = [
  [204, 38, 44], // top: red
  [232, 232, 236],
  [232, 232, 236],
  [42, 76, 184], // bottom: blue
];

const RED: RGB = [196, 30, 38];
const RED_DARK: RGB = [118, 14, 24];
const BLUE: RGB = [34, 78, 196];
const BLUE_DARK: RGB = [18, 40, 112];
const WHITE: RGB = [240, 240, 242];
const GOLD: RGB = [226, 182, 70];

// What people actually wear to a fight: dark and plain.
const CLOTHES: RGB[] = [
  [24, 24, 28],
  [24, 24, 28],
  [40, 42, 48],
  [56, 58, 64],
  [28, 34, 52],
  [36, 30, 26],
  [86, 88, 92],
  [180, 180, 186],
  [60, 48, 40],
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
  spiky: boolean; // hair style
  boots: RGB;
  mood?: "win" | "lose"; // set by the footer's winner scene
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
    trim: red ? WHITE : GOLD,
    skin: red ? [226, 170, 128] : [128, 84, 58],
    hair: red ? [34, 22, 18] : [14, 12, 16],
    spiky: red,
    boots: red ? WHITE : [26, 26, 32],
  };
}

interface Referee {
  x: number;
  walk: number;
  moving: boolean;
  side: -1 | 1; // which side of the fighters he hovers on
  face?: 1 | -1; // fixed facing; otherwise he faces the fighters
  raise?: Vec; // near hand lifted to this point, local coords
}

// ─── Scenery and effects ─────────────────────────────────────────────────────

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

interface Impact {
  x: number;
  y: number;
  age: number;
  heavy: boolean;
  rot: number;
  dir: number;
}

interface Mote {
  x: number;
  y: number;
  r: number;
  phase: number;
}

type Phase = "walkout" | "touch" | "fight" | "break";

// ─── Scene ───────────────────────────────────────────────────────────────────

export class BoxingRing {
  protected ctx: CanvasRenderingContext2D;
  protected w = 0;
  protected h = 0;
  protected scale = 1; // device pixels per world unit
  private time = 0;

  // Layout, recomputed on resize.
  protected cx = 0;
  protected floorY = 0; // front edge of the canvas
  protected depth = 0; // canvas depth (back edge is higher)
  private ringL = 0;
  private ringR = 0;
  private postH = 44;
  private trussY = 0;
  private lamps: number[] = [];
  private motes: Mote[] = [];

  private fans: Fan[] = [];
  protected red = makeBoxer(-1);
  protected blue = makeBoxer(1);
  protected ref: Referee = { x: 0, walk: 0, moving: false, side: 1 };
  private sparks: Spark[] = [];
  private flashes: Flash[] = [];
  private impacts: Impact[] = [];
  private focus: { x: number; y: number; t: number } | null = null;
  private shake = 0;
  private phase: Phase = "walkout";
  private phaseT = 0;
  private excitement = 0.25;
  private flurry = 0;
  private bell = 0;

  constructor(
    private canvas: HTMLCanvasElement,
    width: number,
    height: number,
    scale: number,
  ) {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D is not available");
    this.ctx = ctx;
    this.resize(width, height, scale);
    this.red.x = this.cornerX(-1);
    this.blue.x = this.cornerX(1);
    this.ref.x = this.cx;
    this.bell = 1;
  }

  /** Size in world units, and device pixels per world unit. */
  resize(width: number, height: number, scale: number) {
    width = Math.max(120, Math.round(width));
    height = Math.max(70, Math.round(height));
    const pw = Math.round(width * scale);
    const ph = Math.round(height * scale);
    if (this.canvas.width !== pw || this.canvas.height !== ph) {
      this.canvas.width = pw;
      this.canvas.height = ph;
    }
    this.scale = scale;
    if (width === this.w && height === this.h) return;
    const oldL = this.ringL;
    const oldR = this.ringR;
    this.w = width;
    this.h = height;
    this.layout();
    if (oldR > oldL) {
      const map = (x: number) =>
        this.ringL + ((x - oldL) / (oldR - oldL)) * (this.ringR - this.ringL);
      this.red.x = map(this.red.x);
      this.blue.x = map(this.blue.x);
      this.ref.x = map(this.ref.x);
    }
  }

  protected layout() {
    const { w, h } = this;
    this.cx = Math.round(w / 2);
    this.floorY = h - Math.max(11, Math.round(h * 0.15));
    this.depth = Math.max(5, Math.round(h * 0.07));
    // Leave room for ringside seats on both sides on wide frames.
    const half = Math.round(clamp(w * 0.31, 70, 130));
    this.ringL = this.cx - half;
    this.ringR = this.cx + half;
    this.trussY = Math.max(4, Math.round(h * 0.07));
    this.lamps = [];
    for (let x = this.ringL - 2; x <= this.ringR + 2; x += 18) this.lamps.push(x);

    const rng = mulberry32(11);
    const pick = <T>(list: readonly T[]) => list[Math.floor(rng() * list.length)];

    // Dust hanging in the light over the ring.
    this.motes = [];
    for (let i = 0; i < 46; i += 1) {
      this.motes.push({
        x: lerp(this.ringL, this.ringR, rng()),
        y: lerp(this.trussY + 6, this.floorY - this.depth, rng()),
        r: 0.25 + rng() * 0.45,
        phase: rng() * Math.PI * 2,
      });
    }

    // Ringside crowd: rows of seats on the floor to the left and right of the
    // ring, front row lowest, each row further back sitting a little higher.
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

  protected footY() {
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
    this.flashes.push({ x: fan.x + 4, y: this.fanY(fan) - 5, age: 0 });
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
    this.shake = Math.max(0, this.shake - dt);
    if (this.focus) {
      this.focus.t -= dt;
      if (this.focus.t <= 0) this.focus = null;
    }
    for (const im of this.impacts) im.age += dt;
    this.impacts = this.impacts.filter((im) => im.age < 0.18);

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
      this.burst(hx, hy, 3, [210, 214, 226], 22, 0);
      this.impacts.push({ x: hx, y: hy, age: 0.06, heavy: false, rot: Math.random() * 6, dir: att.dir });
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
    this.impacts.push({ x: hx, y: hy, age: 0, heavy, rot: Math.random() * 6, dir: att.dir });
    // The big ones get the full treatment: focus lines and a jolt of the camera.
    if (heavy && Math.random() < 0.55) {
      this.focus = { x: hx, y: hy, t: 0.14 };
      this.shake = 0.12;
    }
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

  private poly(pts: readonly (readonly [number, number])[]) {
    const c = this.ctx;
    c.beginPath();
    c.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i += 1) c.lineTo(pts[i][0], pts[i][1]);
    c.closePath();
  }

  /**
   * A cel-shaded shape: flat base colour, a hard-edged shadow painted inside
   * the shape's clip, then an ink outline on top.
   */
  private cel(build: () => void, base: string, shadow?: () => void, ink = OUT) {
    const c = this.ctx;
    build();
    c.fillStyle = base;
    c.fill();
    if (shadow) {
      c.save();
      build();
      c.clip();
      shadow();
      c.restore();
    }
    if (ink > 0) {
      build();
      c.lineJoin = "round";
      c.strokeStyle = INK;
      c.lineWidth = ink;
      c.stroke();
    }
  }

  /**
   * A jointed limb (thigh and shin, upper arm and forearm) as thick round
   * strokes: one ink silhouette for the whole chain so the joints stay clean,
   * the base colour on top, then a shadow band down the underside.
   */
  private limb(pts: Vec[], widths: number[], base: string, shadow: string) {
    const c = this.ctx;
    c.lineCap = "round";
    c.lineJoin = "round";
    const seg = (i: number, w: number, style: string, o = 0) => {
      const a = pts[i];
      const b = pts[i + 1];
      let nx = 0;
      let ny = 0;
      if (o) {
        const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        nx = -(b.y - a.y) / len;
        ny = (b.x - a.x) / len;
        // Shadow on the lower side, or the back for a vertical limb.
        if (ny < -0.05 || (Math.abs(ny) <= 0.05 && nx > 0)) {
          nx = -nx;
          ny = -ny;
        }
      }
      c.beginPath();
      c.moveTo(a.x + nx * o, a.y + ny * o);
      c.lineTo(b.x + nx * o, b.y + ny * o);
      c.strokeStyle = style;
      c.lineWidth = w;
      c.stroke();
    };
    for (let i = 0; i < pts.length - 1; i += 1) seg(i, widths[i] + OUT * 2, INK);
    for (let i = 0; i < pts.length - 1; i += 1) seg(i, widths[i], base);
    for (let i = 0; i < pts.length - 1; i += 1) seg(i, widths[i] * 0.42, shadow, widths[i] * 0.26);
  }

  // ─── Arena ───────────────────────────────────────────────────────────────

  private drawArena() {
    const c = this.ctx;
    const { w, h, floorY } = this;
    const sky = c.createLinearGradient(0, 0, 0, floorY);
    sky.addColorStop(0, rgba(ARENA_TOP));
    sky.addColorStop(1, rgba(ARENA_LOW));
    c.fillStyle = sky;
    c.fillRect(0, 0, w, floorY);
    c.fillStyle = rgba([9, 9, 13]);
    c.fillRect(0, floorY, w, h - floorY);
    // A soft glow of spill light behind the ring.
    const glow = c.createRadialGradient(this.cx, floorY - 10, 4, this.cx, floorY - 10, (this.ringR - this.ringL) * 0.75);
    glow.addColorStop(0, rgba(LIGHT, 0.09));
    glow.addColorStop(1, rgba(LIGHT, 0));
    c.fillStyle = glow;
    c.fillRect(0, 0, w, h);
  }

  private drawRig() {
    const c = this.ctx;
    const { ringL, ringR, trussY, floorY, cx } = this;
    const left = ringL - 12;
    const right = ringR + 12;
    const top = trussY + 5;
    const bottom = floorY - this.depth * 0.5;

    // Light shafts from every lamp down onto the canvas, through haze.
    c.save();
    c.globalCompositeOperation = "lighter";
    for (const lx of this.lamps) {
      const bx = lerp(lx, cx, 0.5);
      const g = c.createLinearGradient(0, top, 0, bottom);
      g.addColorStop(0, rgba(LIGHT, 0.12));
      g.addColorStop(1, rgba(LIGHT, 0.025));
      c.fillStyle = g;
      this.poly([
        [lx - 1.2, top],
        [lx + 1.2, top],
        [bx + 11, bottom],
        [bx - 11, bottom],
      ]);
      c.fill();
    }
    // Dust turning slowly in the light.
    for (const m of this.motes) {
      const x = m.x + Math.sin(this.time * 0.25 + m.phase) * 4;
      const y = m.y + Math.cos(this.time * 0.18 + m.phase * 1.3) * 2.5;
      const a = 0.18 + 0.18 * Math.sin(this.time * 0.9 + m.phase);
      c.fillStyle = rgba(LIGHT, a);
      c.beginPath();
      c.arc(x, y, m.r, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();

    // Rigging cables up into the dark.
    c.strokeStyle = rgba(TRUSS, 0.7);
    c.lineWidth = 0.5;
    c.beginPath();
    c.moveTo(left + 8, 0);
    c.lineTo(left + 8, trussY);
    c.moveTo(right - 8, 0);
    c.lineTo(right - 8, trussY);
    c.stroke();

    // The truss: two chords with a zig-zag lattice.
    c.strokeStyle = rgba(TRUSS);
    c.lineWidth = 0.8;
    c.beginPath();
    c.moveTo(left, trussY);
    c.lineTo(right, trussY);
    c.moveTo(left, trussY + 3.5);
    c.lineTo(right, trussY + 3.5);
    for (let x = left; x < right; x += 4) {
      c.moveTo(x, trussY);
      c.lineTo(x + 2, trussY + 3.5);
      c.lineTo(x + 4, trussY);
    }
    c.stroke();

    // Lamp heads with a hot glow.
    for (const lx of this.lamps) {
      c.fillStyle = "#1a1a20";
      c.beginPath();
      c.roundRect(lx - 2, trussY + 3.5, 4, 3, 0.8);
      c.fill();
      const g = c.createRadialGradient(lx, trussY + 7, 0, lx, trussY + 7, 6);
      g.addColorStop(0, rgba(LAMP, 0.95));
      g.addColorStop(0.25, rgba(LAMP, 0.4));
      g.addColorStop(1, rgba(LAMP, 0));
      c.fillStyle = g;
      c.fillRect(lx - 6, trussY + 1, 12, 12);
    }
  }

  // ─── Ring ────────────────────────────────────────────────────────────────

  private ropeYs(base: number) {
    return ROPES.map((_, i) => base - this.postH * (0.88 - i * 0.22));
  }

  private rope(x0: number, x1: number, y: number, color: RGB, width: number, ink = true) {
    const c = this.ctx;
    const sag = (x1 - x0) * 0.008;
    const path = () => {
      c.beginPath();
      c.moveTo(x0, y);
      c.quadraticCurveTo((x0 + x1) / 2, y + sag * 2, x1, y);
    };
    c.lineCap = "round";
    if (ink) {
      path();
      c.strokeStyle = INK;
      c.lineWidth = width + OUT * 1.6;
      c.stroke();
    }
    path();
    c.strokeStyle = rgba(color);
    c.lineWidth = width;
    c.stroke();
    // Shine along the top of the rope.
    c.save();
    c.translate(0, -width * 0.22);
    path();
    c.strokeStyle = rgba(mix(color, [255, 255, 255], 0.6), 0.7);
    c.lineWidth = width * 0.3;
    c.stroke();
    c.restore();
  }

  private drawPost(x: number, base: number, height: number, pad: RGB, dim = 1) {
    const c = this.ctx;
    this.cel(
      () => {
        c.beginPath();
        c.roundRect(x - 1.5, base - height, 3, height, 0.8);
      },
      rgba(shade(POST, dim)),
      () => {
        c.fillStyle = rgba(shade(POST, dim * 0.7));
        c.fillRect(x, base - height, 2, height);
      },
      dim < 1 ? OUT * 0.7 : OUT,
    );
    // Turnbuckle pad covering the rope ties.
    const padH = height * 0.72;
    this.cel(
      () => {
        c.beginPath();
        c.roundRect(x - 2.8, base - height + 2, 5.6, padH, 2);
      },
      rgba(shade(pad, dim)),
      () => {
        c.fillStyle = rgba(shade(pad, dim * 0.7));
        c.fillRect(x + 0.6, base - height, 4, padH + 4);
        c.fillStyle = rgba(mix(pad, [255, 255, 255], 0.5), 0.6 * dim);
        c.fillRect(x - 2, base - height + 3, 0.9, padH - 2);
      },
      dim < 1 ? OUT * 0.7 : OUT,
    );
  }

  private drawRingBack() {
    const c = this.ctx;
    const { ringL, ringR, floorY, depth, cx } = this;
    const back = floorY - depth;
    // Back posts are further away: inset and darker (neutral corners).
    this.drawPost(ringL + 4, back, this.postH - 2, PAD_NEUTRAL, 0.6);
    this.drawPost(ringR - 4, back, this.postH - 2, PAD_NEUTRAL, 0.6);
    this.ropeYs(back).forEach((y, i) =>
      this.rope(ringL + 6, ringR - 6, y, shade(ROPES[i], 0.5), 0.9, false),
    );

    // Canvas, with a pool of light in the middle.
    const g = c.createLinearGradient(0, back, 0, floorY);
    g.addColorStop(0, rgba(CANVAS_BACK));
    g.addColorStop(1, rgba(CANVAS));
    c.fillStyle = g;
    c.fillRect(ringL - 1, back, ringR - ringL + 2, depth);
    c.save();
    c.beginPath();
    c.rect(ringL - 1, back, ringR - ringL + 2, depth);
    c.clip();
    c.translate(cx, back + depth * 0.55);
    c.scale(1, (depth * 1.4) / (ringR - ringL));
    const pool = c.createRadialGradient(0, 0, 0, 0, 0, (ringR - ringL) * 0.5);
    pool.addColorStop(0, "rgba(255,248,232,0.55)");
    pool.addColorStop(1, "rgba(255,248,232,0)");
    c.fillStyle = pool;
    c.fillRect(-(ringR - ringL), -(ringR - ringL), (ringR - ringL) * 2, (ringR - ringL) * 2);
    c.restore();
    c.strokeStyle = INK;
    c.lineWidth = OUT * 0.8;
    c.beginPath();
    c.moveTo(ringL - 1, back);
    c.lineTo(ringR + 1, back);
    c.stroke();
  }

  private drawRingFront() {
    const c = this.ctx;
    const { ringL, ringR, floorY, h, cx } = this;
    const ys = this.ropeYs(floorY);
    // Rope spacers (vertical straps) a third of the way along.
    for (const t of [1 / 3, 2 / 3]) {
      const x = lerp(ringL, ringR, t);
      this.cel(
        () => {
          c.beginPath();
          c.rect(x - 0.6, ys[0], 1.2, ys[ys.length - 1] - ys[0]);
        },
        rgba([210, 210, 214]),
        undefined,
        OUT * 0.6,
      );
    }
    ys.forEach((y, i) => this.rope(ringL + 1, ringR - 1, y, ROPES[i], 1.3));
    this.drawPost(ringL, floorY, this.postH, RED);
    this.drawPost(ringR, floorY, this.postH, BLUE);

    // Apron skirt below the canvas, with a plain board panel in the middle.
    const apronH = h - floorY;
    const g = c.createLinearGradient(0, floorY, 0, h);
    g.addColorStop(0, rgba([30, 34, 50]));
    g.addColorStop(1, rgba(APRON));
    this.cel(
      () => {
        c.beginPath();
        c.rect(ringL - 3, floorY, ringR - ringL + 6, apronH + 2);
      },
      "#000",
      () => {
        c.fillStyle = g;
        c.fillRect(ringL - 3, floorY, ringR - ringL + 6, apronH + 2);
        c.fillStyle = rgba(RED_DARK);
        c.fillRect(ringL - 3, floorY, 3, apronH + 2);
        c.fillStyle = rgba(BLUE_DARK);
        c.fillRect(ringR, floorY, 3, apronH + 2);
      },
    );
    const pw = (ringR - ringL) * 0.34;
    c.strokeStyle = rgba([70, 78, 110], 0.8);
    c.lineWidth = 0.5;
    c.beginPath();
    c.roundRect(cx - pw / 2, floorY + 3, pw, Math.max(2, apronH - 6), 1);
    c.stroke();
  }

  // ─── Crowd ───────────────────────────────────────────────────────────────

  private drawCrowd() {
    const c = this.ctx;
    const ex = this.excitement;
    for (const f of this.fans) {
      const fade = 1 - f.row * 0.16; // further rows sit in more darkness
      const hype = ex * (0.35 + f.eager * 0.85);
      const standing = hype > 0.78;
      const up = standing && Math.sin(this.time * 7 + f.phase) > 0.3;
      const y = this.fanY(f) - (standing ? 3 : 0);
      const x = f.x;
      const toward = f.facing; // the ring is this way
      // Mostly silhouettes against the ring light, with a rim of light on the
      // side of each person that faces the ring.
      const body = rgba(shade(mix(f.clothes, [8, 8, 12], 0.45), fade));
      const skin = rgba(shade(f.skin, 0.38 * fade));
      const hair = rgba(shade(f.hair, 0.7 * fade));
      const rim = rgba(LIGHT, 0.55 * fade);
      const near = toward === 1 ? x + 8 : x; // ring-side edge

      if (up) {
        c.lineCap = "round";
        c.strokeStyle = body;
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(near - toward * 1.5, y + 1);
        c.lineTo(near + toward * 0.5, y - 9);
        if (f.eager > 0.6) {
          const far = toward === 1 ? x : x + 8;
          c.moveTo(far + toward * 1.5, y + 1);
          c.lineTo(far - toward * 0.5, y - 9);
        }
        c.stroke();
      }

      // Shoulders running down out of view.
      c.fillStyle = body;
      c.beginPath();
      c.moveTo(x, y + 13);
      c.lineTo(x, y + 2);
      c.quadraticCurveTo(x, y - 0.5, x + 2.5, y - 0.8);
      c.lineTo(x + 5.5, y - 0.8);
      c.quadraticCurveTo(x + 8, y - 0.5, x + 8, y + 2);
      c.lineTo(x + 8, y + 13);
      c.closePath();
      c.fill();
      // Head.
      c.fillStyle = skin;
      c.beginPath();
      c.ellipse(x + 4, y - 4.2, 2.7, 3.1, 0, 0, Math.PI * 2);
      c.fill();
      if (!f.bald) {
        c.fillStyle = hair;
        c.beginPath();
        c.ellipse(x + 4 - toward * 0.5, y - 5.6, 2.9, 2.1, 0, Math.PI, Math.PI * 2);
        c.lineTo(x + 4 - toward * 2.9, y - 3.4);
        c.fill();
      }
      // Rim light.
      c.strokeStyle = rim;
      c.lineWidth = 0.6;
      c.beginPath();
      const a0 = toward === 1 ? -1.1 : Math.PI - 0.9;
      c.ellipse(x + 4, y - 4.2, 2.5, 2.9, 0, a0, a0 + 2);
      c.moveTo(near - toward * 0.4, y + 0.6);
      c.lineTo(near - toward * 0.4, y + 12);
      c.stroke();
      if (up) {
        c.fillStyle = skin;
        c.beginPath();
        c.arc(near + toward * 0.5, y - 9.6, 1.1, 0, Math.PI * 2);
        c.fill();
      } else if (f.phone) {
        // Filming it: a glowing phone held up in front of the face.
        const px = near + toward * 0.6;
        const g = c.createRadialGradient(px, y - 4.5, 0, px, y - 4.5, 5);
        g.addColorStop(0, "rgba(170,210,255,0.35)");
        g.addColorStop(1, "rgba(170,210,255,0)");
        c.fillStyle = g;
        c.fillRect(px - 5, y - 9.5, 10, 10);
        c.fillStyle = "rgba(200,228,255,0.95)";
        c.fillRect(px - 0.9, y - 6, 1.8, 3);
      }
    }
    for (const fl of this.flashes) this.sparkle(fl.x, fl.y, 1 - fl.age / 0.12, 3.2);
  }

  /** Four-point camera-flash sparkle. */
  private sparkle(x: number, y: number, a: number, r: number) {
    const c = this.ctx;
    const g = c.createRadialGradient(x, y, 0, x, y, r * 1.4);
    g.addColorStop(0, `rgba(255,255,255,${0.6 * a})`);
    g.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = g;
    c.fillRect(x - r * 1.4, y - r * 1.4, r * 2.8, r * 2.8);
    c.fillStyle = `rgba(255,255,255,${a})`;
    c.beginPath();
    c.moveTo(x, y - r);
    c.quadraticCurveTo(x, y, x + r, y);
    c.quadraticCurveTo(x, y, x, y + r);
    c.quadraticCurveTo(x, y, x - r, y);
    c.quadraticCurveTo(x, y, x, y - r);
    c.fill();
  }

  // ─── People in the ring ──────────────────────────────────────────────────

  /** Two-bone arm: shoulder → elbow → glove. Elbow bends down, or up for a hook. */
  protected elbow(s: Vec, hand: Vec, up: boolean): Vec {
    const U = 8;
    const F = 8;
    const dx = hand.x - s.x;
    const dy = hand.y - s.y;
    const d = clamp(Math.hypot(dx, dy), 1, U + F - 0.01);
    const a = Math.acos(clamp((U * U + d * d - F * F) / (2 * U * d), -1, 1));
    const ang = Math.atan2(dy, dx) + (up ? -a : a);
    return { x: s.x + Math.cos(ang) * U, y: s.y + Math.sin(ang) * U };
  }

  /** How far into a punch's throw this boxer's hand is, 0–1, for the smear. */
  private smear(b: Boxer, lead: boolean): number {
    if (b.action === "none" || b.action === "slip") return 0;
    const leadMove = b.action === "jab" || b.action === "hook";
    if (leadMove !== lead) return 0;
    const spec = MOVES[b.action];
    const t = b.actionT;
    if (t < spec.peak * 0.4 || t > spec.peak + 0.05) return 0;
    return t < spec.peak ? (t - spec.peak * 0.4) / (spec.peak * 0.6) : 1 - (t - spec.peak) / 0.05;
  }

  private drawSmear(from: Vec, to: Vec, k: number) {
    if (k <= 0.05) return;
    const c = this.ctx;
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    c.lineCap = "round";
    for (const [off, l, a] of [
      [-2.2, 9, 0.5],
      [0, 13, 0.75],
      [2.2, 8, 0.45],
    ] as const) {
      const sx = to.x - ux * 3 - uy * off;
      const sy = to.y - uy * 3 + ux * off;
      const g = this.ctx.createLinearGradient(sx, sy, sx - ux * l, sy - uy * l);
      g.addColorStop(0, `rgba(255,255,255,${a * k})`);
      g.addColorStop(1, "rgba(255,255,255,0)");
      c.strokeStyle = g;
      c.lineWidth = 0.7;
      c.beginPath();
      c.moveTo(sx, sy);
      c.lineTo(sx - ux * l * k, sy - uy * l * k);
      c.stroke();
    }
  }

  private glove(at: Vec, color: RGB) {
    const c = this.ctx;
    const { x, y } = at;
    this.cel(
      () => {
        c.beginPath();
        c.ellipse(x + 0.4, y, 3.5, 3.15, 0, 0, Math.PI * 2);
      },
      rgba(color),
      () => {
        c.fillStyle = rgba(shade(color, 0.6));
        c.beginPath();
        c.ellipse(x - 0.6, y + 2.6, 4.4, 2.3, 0, 0, Math.PI * 2);
        c.fill();
        // Laced cuff at the wrist.
        c.fillStyle = rgba(WHITE);
        c.fillRect(x - 3.6, y - 3.5, 1.6, 7);
        // Glossy leather highlight.
        c.fillStyle = "rgba(255,255,255,0.8)";
        c.beginPath();
        c.ellipse(x + 1.4, y - 1.6, 1.5, 0.7, -0.35, 0, Math.PI * 2);
        c.fill();
      },
    );
  }

  protected drawBoxer(b: Boxer) {
    const c = this.ctx;
    const foot = this.footY();
    const skin = b.skin;
    const skinC = rgba(skin);
    const skinS = rgba(shade(skin, 0.74));
    const farC = rgba(shade(skin, 0.8));
    const farS = rgba(shade(skin, 0.6));
    const bob = b.moving ? 0 : Math.sin(b.bob) * 0.7;
    const cr = b.crouch + bob; // upper body drops by this
    const l = b.lean; // upper body shifts forward by this
    const hd = l + b.head;
    const step = b.moving ? Math.sin(b.walk) : 0;
    const hurt = b.hitT > 0;

    // Contact shadow on the canvas.
    c.fillStyle = "rgba(0,0,0,0.35)";
    c.beginPath();
    c.ellipse(b.x, foot + 0.6, 11, 1.6, 0, 0, Math.PI * 2);
    c.fill();

    c.save();
    c.translate(b.x, foot);
    c.scale(b.dir, 1);

    // Rear arm, behind the body.
    const rs = { x: -2 + l, y: -36 + cr };
    const rh = { x: b.rear.x + l, y: b.rear.y + cr };
    const re = this.elbow(rs, rh, false);
    this.limb([rs, re, rh], [3.4, 3], farC, farS);
    this.drawSmear(rs, rh, this.smear(b, false));
    this.glove(rh, shade(b.trunks, 0.78));

    // Legs: orthodox stance, knees bent; rear leg first.
    const hipY = -21 + Math.min(cr, 3);
    const kneeY = -11 + Math.min(cr, 4) / 2;
    const rf = -7 - step * 2;
    const lf = 6 + step * 2;
    this.limb(
      [{ x: -2, y: hipY }, { x: -5 + step, y: kneeY }, { x: rf, y: -5 }],
      [4.6, 3.6],
      farC,
      farS,
    );
    this.boot(rf, shade(b.boots, 0.8));
    this.limb(
      [{ x: 2, y: hipY }, { x: 5 - step, y: kneeY }, { x: lf, y: -5 }],
      [4.6, 3.6],
      skinC,
      skinS,
    );
    this.boot(lf, b.boots);

    // Trunks: waistband, side stripe.
    const ty = -27 + cr;
    const tl = l / 2;
    const legH = 8.5 - Math.min(cr, 3);
    this.cel(
      () =>
        this.poly([
          [-5.2 + tl, ty],
          [5.4 + tl, ty],
          [6.4 + tl, ty + legH],
          [1 + tl, ty + legH - 1.4],
          [-5.8 + tl, ty + legH],
        ]),
      rgba(b.trunks),
      () => {
        c.fillStyle = rgba(b.trunksDark);
        c.fillRect(-9, ty - 1, 7.6 + tl, 12);
        c.fillRect(-9, ty + legH - 2.6, 20, 4);
        c.fillStyle = rgba(b.trim);
        c.fillRect(-9, ty, 20, 1.9);
        c.fillRect(4.3 + tl, ty + 1.9, 0.9, 9);
        c.fillStyle = "rgba(255,255,255,0.25)";
        c.fillRect(1.6 + tl, ty + 2.6, 2.2, 0.6);
      },
    );

    // Neck, under the torso and head.
    const top = -38 + cr;
    this.limb([{ x: 0.4 + l, y: top + 1 }, { x: 0.6 + hd, y: top - 2.4 }], [2.8], skinC, skinS);

    // Torso: V-taper, hard shadow on the far side and under the chest.
    this.cel(
      () =>
        this.poly([
          [-5.2 + l, top + 1.4],
          [-1.6 + l, top - 0.4],
          [2.4 + l, top - 0.4],
          [6.2 + l, top + 1.4],
          [5.4 + l * 0.8, top + 6],
          [4.4 + tl, top + 11.2],
          [-4.2 + tl, top + 11.2],
          [-4.8 + l * 0.8, top + 6],
        ]),
      skinC,
      () => {
        c.fillStyle = skinS;
        c.fillRect(-9, top - 2, 7.6 + l * 0.9, 16);
        this.poly([
          [0 + l, top + 4.6],
          [6 + l, top + 4.2],
          [6 + l, top + 5.6],
          [0.4 + l, top + 5.8],
        ]);
        c.fill();
        c.strokeStyle = rgba(shade(skin, 0.6), 0.9);
        c.lineWidth = 0.4;
        c.beginPath();
        for (const ay of [7.4, 9.2]) {
          c.moveTo(1 + l * 0.7, top + ay);
          c.lineTo(2.4 + l * 0.7, top + ay);
          c.moveTo(3 + l * 0.7, top + ay);
          c.lineTo(4.2 + l * 0.7, top + ay);
        }
        c.moveTo(2.7 + l * 0.7, top + 6.4);
        c.lineTo(2.7 + l * 0.6, top + 10.4);
        c.stroke();
        c.fillStyle = "rgba(255,255,255,0.28)";
        c.beginPath();
        c.ellipse(4 + l, top + 1.6, 1.6, 0.7, -0.2, 0, Math.PI * 2);
        c.fill();
      },
    );

    this.drawHead(b, hd, top - 10, hurt);

    // Lead arm, in front.
    const ls = { x: 2 + l, y: -36 + cr };
    const lh = { x: b.lead.x + l, y: b.lead.y + cr };
    const le = this.elbow(ls, lh, b.leadHook);
    this.limb([ls, le, lh], [3.6, 3.2], skinC, skinS);
    this.drawSmear(ls, lh, this.smear(b, true));
    this.glove(lh, b.trunks);

    c.restore();
  }

  private drawHead(b: Boxer, hd: number, hy: number, hurt: boolean) {
    const c = this.ctx;
    const skin = b.skin;
    const X = (x: number) => x + hd;
    const Y = (y: number) => hy + y;
    const head = () => {
      c.beginPath();
      c.moveTo(X(-2.6), Y(7.6));
      c.bezierCurveTo(X(-4.8), Y(4), X(-3.8), Y(-0.6), X(0.4), Y(-0.7));
      c.bezierCurveTo(X(3.1), Y(-0.8), X(4.5), Y(0.6), X(4.4), Y(2.4));
      c.lineTo(X(5.3), Y(4.7)); // nose
      c.lineTo(X(4.5), Y(5.2));
      c.lineTo(X(4.7), Y(6.6)); // mouth
      c.quadraticCurveTo(X(4.6), Y(8.4), X(2.8), Y(8.8)); // chin
      c.lineTo(X(0.6), Y(9));
      c.closePath();
    };
    this.cel(head, rgba(skin), () => {
      c.fillStyle = rgba(shade(skin, 0.74));
      // Far side of the face and the shadow under the hair line.
      c.fillRect(X(-6), Y(-2), 5.4, 12);
      c.beginPath();
      c.moveTo(X(-1), Y(2.2));
      c.lineTo(X(4.8), Y(1.8));
      c.lineTo(X(4.8), Y(2.9));
      c.lineTo(X(-1), Y(3.6));
      c.fill();
      c.beginPath();
      c.moveTo(X(0.6), Y(9.2));
      c.lineTo(X(4.8), Y(7.4));
      c.lineTo(X(4.8), Y(9.4));
      c.fill();
      // Ear.
      c.strokeStyle = rgba(shade(skin, 0.5));
      c.lineWidth = 0.45;
      c.beginPath();
      c.ellipse(X(-0.7), Y(4.6), 0.9, 1.3, 0, 0, Math.PI * 2);
      c.stroke();
    });

    // Hair: spiky and swept back for red, a tight crop for blue.
    const hair = rgba(b.hair);
    const hairHi = rgba(mix(b.hair, [140, 140, 170], 0.45));
    const spikes: readonly (readonly [number, number])[] = b.spiky
      ? [
          [4.6, 2],
          [3.6, -1.8],
          [2.6, -0.5],
          [1.1, -3],
          [0.2, -0.9],
          [-1.8, -2.8],
          [-2, -0.4],
          [-4.8, -0.9],
          [-3.4, 1.3],
          [-5.8, 2.4],
          [-3.6, 3.4],
          [-4.8, 5.4],
          [-2.6, 5.2],
          [-1.4, 3.4],
          [0.8, 1.6],
          [2.8, 1.6],
          [3.4, 3.2],
        ]
      : [
          [4.3, 1.6],
          [3.4, -0.2],
          [1.6, -1.1],
          [0.6, -0.6],
          [-1.2, -1.2],
          [-2.8, -0.6],
          [-4, 0.8],
          [-4.6, 3],
          [-3.8, 5.2],
          [-2.6, 4.4],
          [-1.4, 2.6],
          [0.8, 1.4],
          [3, 1.4],
        ];
    this.cel(
      () => this.poly(spikes.map(([x, y]) => [X(x), Y(y)] as const)),
      hair,
      () => {
        c.strokeStyle = hairHi;
        c.lineWidth = 0.5;
        c.beginPath();
        c.moveTo(X(-2.4), Y(0.2));
        c.quadraticCurveTo(X(0), Y(-0.8), X(2.4), Y(0));
        if (b.spiky) {
          c.moveTo(X(-3.6), Y(1.8));
          c.lineTo(X(-1.6), Y(0.8));
        }
        c.stroke();
      },
    );

    // Face: a sharp, determined eye and brow; squeezed shut on a hit.
    c.strokeStyle = INK;
    c.lineCap = "round";
    if (b.mood === "lose") {
      // Eyes down, lid heavy.
      c.lineWidth = 0.6;
      c.beginPath();
      c.moveTo(X(1.7), Y(4));
      c.quadraticCurveTo(X(2.8), Y(4.6), X(3.7), Y(4.2));
      c.stroke();
    } else if (hurt && b.hitHigh) {
      c.lineWidth = 0.6;
      c.beginPath();
      c.moveTo(X(1.8), Y(3.2));
      c.lineTo(X(3), Y(3.9));
      c.lineTo(X(1.9), Y(4.5));
      c.stroke();
    } else {
      c.fillStyle = INK;
      this.poly([
        [X(1.6), Y(3.5)],
        [X(3.8), Y(3.3)],
        [X(3.5), Y(4.3)],
        [X(2), Y(4.4)],
      ]);
      c.fill();
      c.fillStyle = "#fff";
      c.beginPath();
      c.arc(X(2.9), Y(3.7), 0.32, 0, Math.PI * 2);
      c.fill();
    }
    c.fillStyle = rgba(shade(b.hair, 0.8));
    this.poly(
      b.mood
        ? [
            // Brow lifted: proud for the winner, sagging for the loser.
            [X(1.2), Y(2.6)],
            [X(4.1), Y(b.mood === "win" ? 2 : 2.4)],
            [X(4), Y(b.mood === "win" ? 2.4 : 2.8)],
            [X(1.3), Y(3.2)],
          ]
        : [
            [X(1.2), Y(2.3)],
            [X(4.1), Y(2.9)],
            [X(4), Y(3.3)],
            [X(1.3), Y(2.9)],
          ],
    );
    c.fill();
    // Mouth: a set line, open when hurt; a grin or a frown after the fight.
    c.lineWidth = 0.45;
    c.beginPath();
    if (b.mood === "win") {
      c.moveTo(X(2.9), Y(6.4));
      c.quadraticCurveTo(X(3.8), Y(7.6), X(4.8), Y(6.2));
    } else if (b.mood === "lose") {
      c.moveTo(X(3.3), Y(7.2));
      c.quadraticCurveTo(X(3.9), Y(6.6), X(4.6), Y(7.1));
    } else {
      c.moveTo(X(3.4), Y(6.9));
      c.lineTo(X(4.6), Y(hurt ? 7.4 : 6.8));
    }
    c.stroke();
  }

  private boot(x: number, color: RGB) {
    const c = this.ctx;
    this.cel(
      () =>
        this.poly([
          [x - 2.2, -8],
          [x + 1.9, -8],
          [x + 2.3, -2.6],
          [x + 4.4, -1.6],
          [x + 4.6, 0],
          [x - 2.5, 0],
        ]),
      rgba(color),
      () => {
        c.fillStyle = rgba(shade(color, 0.65));
        c.fillRect(x - 3, -9, 2, 10);
        c.fillRect(x - 3, -0.9, 9, 1);
        c.fillStyle = rgba(WHITE);
        c.fillRect(x - 3, -8.2, 6, 1.4); // sock
      },
    );
  }

  protected drawReferee() {
    const c = this.ctx;
    const r = this.ref;
    const foot = this.footY() - this.depth * 0.35; // a step further back
    const step = r.moving ? Math.sin(r.walk) * 2 : 0;
    const mid = (this.red.x + this.blue.x) / 2;
    const dir = r.face ?? (mid >= r.x ? 1 : -1);
    const shirt: RGB = [226, 226, 232];
    const pants: RGB = [26, 26, 32];
    const skin: RGB = [200, 154, 120];

    c.save();
    c.translate(r.x, foot);
    c.scale(dir, 1);
    c.fillStyle = "rgba(0,0,0,0.28)";
    c.beginPath();
    c.ellipse(0, 0.4, 7, 1.2, 0, 0, Math.PI * 2);
    c.fill();
    const pc = rgba(pants);
    const ps = rgba(shade(pants, 0.5));
    this.limb([{ x: -1.5, y: -20 }, { x: -2 - step, y: -10 }, { x: -2.5 - step, y: -2 }], [3.6, 3], pc, ps);
    this.limb([{ x: 1.5, y: -20 }, { x: 2 + step, y: -10 }, { x: 2.5 + step, y: -2 }], [3.6, 3], pc, ps);
    for (const sx of [-2.5 - step, 2.5 + step]) {
      this.cel(() => {
        c.beginPath();
        c.roundRect(sx - 2, -2.4, 5, 2.4, 1);
      }, "#121216");
    }
    // Far arm.
    this.limb([{ x: -2.5, y: -34 }, { x: -3.5, y: -27 }, { x: -2, y: -21 }], [2.8, 2.4], rgba(shade(skin, 0.8)), rgba(shade(skin, 0.6)));
    // Shirt and trousers top.
    this.cel(
      () =>
        this.poly([
          [-4.6, -35.4],
          [4.6, -35.4],
          [5, -20],
          [-4.6, -20],
        ]),
      rgba(shirt),
      () => {
        c.fillStyle = rgba(shade(shirt, 0.78));
        c.fillRect(-6, -37, 4, 18);
        c.fillStyle = pc;
        c.fillRect(-6, -22, 12, 3);
      },
    );
    this.limb([{ x: 0.5, y: -34.4 }, { x: 0.5, y: -37.6 }], [2.4], rgba(skin), rgba(shade(skin, 0.75)));
    // Bow tie.
    c.fillStyle = INK;
    this.poly([
      [-0.8, -35.6],
      [2.8, -34.6],
      [2.8, -33.4],
      [-0.8, -34.4],
    ]);
    c.fill();
    // Head with short grey hair.
    const hy = -46;
    this.cel(
      () => {
        c.beginPath();
        c.ellipse(0.8, hy + 4.4, 3.8, 4.6, 0, 0, Math.PI * 2);
      },
      rgba(skin),
      () => {
        c.fillStyle = rgba(shade(skin, 0.75));
        c.fillRect(-4, hy - 1, 3.6, 11);
        c.fillStyle = rgba([150, 150, 156]);
        c.beginPath();
        c.ellipse(0.4, hy + 1.4, 4.4, 2.6, 0, Math.PI, Math.PI * 2);
        c.lineTo(-3, hy + 4.5);
        c.fill();
        c.fillStyle = INK;
        c.fillRect(2.4, hy + 3.4, 1.1, 0.7);
      },
    );
    // Near arm: hanging, or lifting the winner's hand.
    if (r.raise) {
      const s = { x: 2.5, y: -34 };
      const hand = r.raise;
      this.limb([s, this.elbow(s, hand, false), hand], [2.8, 2.4], rgba(skin), rgba(shade(skin, 0.74)));
      this.cel(
        () => {
          c.beginPath();
          c.ellipse(hand.x, hand.y, 1.8, 2, 0, 0, Math.PI * 2);
        },
        rgba(skin),
        () => {
          c.fillStyle = rgba(shade(skin, 0.74));
          c.fillRect(hand.x - 3, hand.y + 0.4, 6, 3);
        },
      );
    } else {
      this.limb([{ x: 2.5, y: -34 }, { x: 3.6, y: -27 }, { x: 2.4, y: -21 }], [2.8, 2.4], rgba(skin), rgba(shade(skin, 0.74)));
    }
    c.restore();
  }

  // ─── Effects ─────────────────────────────────────────────────────────────

  private drawSparks() {
    const c = this.ctx;
    for (const s of this.sparks) {
      const a = 1 - s.age / s.life;
      c.fillStyle = rgba(s.color, a);
      c.beginPath();
      c.ellipse(s.x, s.y, 0.7, 0.5, Math.atan2(s.vy, s.vx), 0, Math.PI * 2);
      c.fill();
    }
  }

  private drawImpacts() {
    const c = this.ctx;
    for (const im of this.impacts) {
      const k = im.age / 0.18;
      const r = (im.heavy ? 9 : 6) * (0.65 + k * 0.6);
      const a = 1 - k;
      const n = im.heavy ? 12 : 9;
      // Burst: spiky star, white core, ink rim.
      const star = (scale: number) => {
        c.beginPath();
        for (let i = 0; i < n * 2; i += 1) {
          const ang = im.rot + (i / (n * 2)) * Math.PI * 2;
          const rr = (i % 2 ? r * 0.42 : r) * scale;
          const px = im.x + Math.cos(ang) * rr;
          const py = im.y + Math.sin(ang) * rr * 0.85;
          if (i) c.lineTo(px, py);
          else c.moveTo(px, py);
        }
        c.closePath();
      };
      c.globalAlpha = a;
      star(1);
      c.fillStyle = "#fff";
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = OUT;
      c.lineJoin = "miter";
      c.stroke();
      star(0.55);
      c.fillStyle = "#ffe08a";
      c.fill();
      // Speed lines flying out of it.
      c.strokeStyle = "#fff";
      c.lineWidth = 0.6;
      c.beginPath();
      for (let i = 0; i < 6; i += 1) {
        const ang = im.rot * 1.7 + i * 1.05;
        const r0 = r * 1.1;
        const r1 = r * (1.6 + (i % 2) * 0.5);
        c.moveTo(im.x + Math.cos(ang) * r0, im.y + Math.sin(ang) * r0);
        c.lineTo(im.x + Math.cos(ang) * r1, im.y + Math.sin(ang) * r1);
      }
      c.stroke();
      c.globalAlpha = 1;
    }
  }

  /** Manga focus lines rushing in to the point of a heavy hit. */
  private drawFocus() {
    if (!this.focus) return;
    const c = this.ctx;
    const { x, y, t } = this.focus;
    const a = t / 0.14;
    const R = Math.hypot(this.w, this.h);
    c.fillStyle = `rgba(255,255,255,${0.1 * a})`;
    c.fillRect(0, 0, this.w, this.h);
    c.fillStyle = `rgba(255,255,255,${0.5 * a})`;
    for (let i = 0; i < 44; i += 1) {
      const ang = (i / 44) * Math.PI * 2 + Math.random() * 0.08;
      const r0 = rand(24, 46);
      const wdt = rand(0.012, 0.03);
      c.beginPath();
      c.moveTo(x + Math.cos(ang) * r0, y + Math.sin(ang) * r0);
      c.lineTo(x + Math.cos(ang - wdt) * R, y + Math.sin(ang - wdt) * R);
      c.lineTo(x + Math.cos(ang + wdt) * R, y + Math.sin(ang + wdt) * R);
      c.closePath();
      c.fill();
    }
  }

  draw() {
    const c = this.ctx;
    c.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    c.clearRect(0, 0, this.w, this.h);
    c.save();
    if (this.shake > 0) {
      const s = this.shake * 10;
      c.translate(rand(-s, s), rand(-s, s) * 0.6);
    }
    this.drawArena();
    this.drawRig();
    this.drawRingBack();
    this.drawReferee();
    const [a, b] = this.red.x <= this.blue.x ? [this.red, this.blue] : [this.blue, this.red];
    this.drawBoxer(a);
    this.drawBoxer(b);
    this.drawSparks();
    this.drawImpacts();
    this.drawRingFront();
    this.drawCrowd();
    c.restore();
    this.drawFocus();
    if (this.bell > 0) {
      c.fillStyle = rgba(LAMP, this.bell * 0.06);
      c.fillRect(0, 0, this.w, this.h);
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
