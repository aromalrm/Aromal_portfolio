import { BoxingRing, INK, WHITE, rgba, shade, type RGB, type Vec } from "@/lib/boxing-ring";

// ─────────────────────────────────────────────────────────────────────────────
// After the bell: the red and blue boxers and the referee from the ring under
// the hero, posed for the decision. All three stand straight and face the
// front. The referee, in the middle, holds both boxers by the wrist: blue's
// arm lifted high as the winner, red's held down. A still frame on a
// transparent background, with a pool of light on the canvas under them.
//
// Local coordinates for each figure: x = 0 down the middle of the body,
// feet at y = 0, up is negative. The viewer's left is negative x.
// ─────────────────────────────────────────────────────────────────────────────

const BOXER_SHOULDER = 6.2; // half shoulder width
const BOXER_SHOULDER_Y = -36.6;
const REF_SHOULDER = 4.6;
const REF_SHOULDER_Y = -34.4;
const SPACING = 20; // referee to each boxer, centre to centre
const ARM = 8; // upper arm and forearm length

type Boxer = BoxingRing["red"];

/**
 * Elbow for a two-bone arm, bent away from the body (`out` = ±1), or, for an
 * arm reaching down, bent downward.
 */
function bend(s: Vec, hand: Vec, out: 1 | -1, down = false): Vec {
  const dx = hand.x - s.x;
  const dy = hand.y - s.y;
  const d = Math.min(Math.max(Math.hypot(dx, dy), 1), ARM * 2 - 0.01);
  const a = Math.acos(d / (2 * ARM));
  const base = Math.atan2(dy, dx);
  const e1 = { x: s.x + Math.cos(base + a) * ARM, y: s.y + Math.sin(base + a) * ARM };
  const e2 = { x: s.x + Math.cos(base - a) * ARM, y: s.y + Math.sin(base - a) * ARM };
  if (down) return e1.y > e2.y ? e1 : e2;
  return (e1.x - e2.x) * out > 0 ? e1 : e2;
}

/** The point `k` units from `from` toward `to`. */
function toward(from: Vec, to: Vec, k: number): Vec {
  const len = Math.hypot(to.x - from.x, to.y - from.y) || 1;
  return { x: from.x + ((to.x - from.x) / len) * k, y: from.y + ((to.y - from.y) / len) * k };
}

interface Pose {
  x: number; // world x of the figure
  left: Vec; // hand targets, local coords
  right: Vec;
}

export class WinnerScene extends BoxingRing {
  /** Warm spotlight behind them: on for the dark theme, off on a light page. */
  spotlight = true;

  protected layout() {
    this.cx = Math.round(this.w / 2);
    this.floorY = this.h - 4;
    this.depth = 4;
  }

  draw() {
    const c = this.ctx;
    const { cx, w, h } = this;
    const foot = this.footY();

    // Red (loser) on the left, blue (winner) on the right. Each has the arm
    // nearest the referee held by him; the other hangs at the side.
    const red: Pose = { x: cx - SPACING, left: { x: -8.4, y: -22.5 }, right: { x: 10.4, y: -21.5 } };
    const blue: Pose = { x: cx + SPACING, left: { x: -8.2, y: -50.5 }, right: { x: 8.4, y: -22.5 } };

    // The referee grips each held arm at the wrist, just past the glove.
    const wrist = (p: Pose, side: 1 | -1) => {
      const s = { x: side * BOXER_SHOULDER, y: BOXER_SHOULDER_Y };
      const hand = side === 1 ? p.right : p.left;
      const at = toward(hand, bend(s, hand, side), 3.8);
      return { x: p.x + at.x - cx, y: at.y };
    };
    const ref: Pose = { x: cx, left: wrist(red, 1), right: wrist(blue, -1) };

    c.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    c.clearRect(0, 0, w, h);

    if (this.spotlight) {
      const glow = c.createRadialGradient(cx, foot - 28, 2, cx, foot - 28, 46);
      glow.addColorStop(0, "rgba(255,232,190,0.16)");
      glow.addColorStop(1, "rgba(255,232,190,0)");
      c.fillStyle = glow;
      c.fillRect(0, 0, w, h);
    }

    // The lit canvas under their feet.
    c.save();
    c.translate(cx, foot);
    c.scale(1, 0.12);
    const mat = c.createRadialGradient(0, 0, 4, 0, 0, 58);
    mat.addColorStop(0, "rgba(196,196,194,0.85)");
    mat.addColorStop(0.7, "rgba(196,196,194,0.45)");
    mat.addColorStop(1, "rgba(196,196,194,0)");
    c.fillStyle = mat;
    c.beginPath();
    c.arc(0, 0, 58, 0, Math.PI * 2);
    c.fill();
    c.restore();

    this.boxer(this.red, red, foot, "lose");
    this.boxer(this.blue, blue, foot, "win");
    this.referee(ref, foot);
  }

  // ─── Pieces ──────────────────────────────────────────────────────────────

  private shadowAt(x: number, foot: number, rx: number) {
    const c = this.ctx;
    c.fillStyle = "rgba(0,0,0,0.35)";
    c.beginPath();
    c.ellipse(x, foot + 0.6, rx, 1.6, 0, 0, Math.PI * 2);
    c.fill();
  }

  /** Glove seen from the front, with its white cuff toward the wrist. */
  private frontGlove(hand: Vec, elbow: Vec, color: RGB) {
    const c = this.ctx;
    this.limb([toward(hand, elbow, 2.4), toward(hand, elbow, 3.6)], [3.6], rgba(WHITE), rgba(shade(WHITE, 0.8)));
    this.cel(
      () => {
        c.beginPath();
        c.ellipse(hand.x, hand.y, 3.4, 3.5, 0, 0, Math.PI * 2);
      },
      rgba(color),
      () => {
        c.fillStyle = rgba(shade(color, 0.62));
        c.beginPath();
        c.ellipse(hand.x + 1.6, hand.y + 1.8, 3.4, 3.2, 0, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = "rgba(255,255,255,0.8)";
        c.beginPath();
        c.ellipse(hand.x - 1.2, hand.y - 1.5, 1.4, 0.8, -0.5, 0, Math.PI * 2);
        c.fill();
      },
    );
  }

  private frontBoot(x: number, color: RGB) {
    const c = this.ctx;
    this.cel(
      () =>
        this.poly([
          [x - 2.3, -8],
          [x + 2.3, -8],
          [x + 2.6, -1.6],
          [x + 3, 0],
          [x - 3, 0],
          [x - 2.6, -1.6],
        ]),
      rgba(color),
      () => {
        c.fillStyle = rgba(shade(color, 0.65));
        c.fillRect(x + 0.6, -9, 3, 10);
        c.fillRect(x - 4, -0.9, 8, 1);
        c.fillStyle = rgba(WHITE);
        c.fillRect(x - 3, -8.2, 6, 1.4); // sock
      },
    );
  }

  private boxer(b: Boxer, p: Pose, foot: number, mood: "win" | "lose") {
    const c = this.ctx;
    const skin = b.skin;
    const skinC = rgba(skin);
    const skinS = rgba(shade(skin, 0.74));
    const drop = mood === "lose" ? 0.8 : 0; // the loser's shoulders sag a little

    this.shadowAt(p.x, foot, 12);
    c.save();
    c.translate(p.x, foot);

    // Legs, standing straight, and boots.
    for (const side of [-1, 1] as const) {
      this.limb(
        [
          { x: side * 2.8, y: -21 },
          { x: side * 3.1, y: -11 },
          { x: side * 3.3, y: -6 },
        ],
        [4.6, 3.8],
        skinC,
        skinS,
      );
      this.frontBoot(side * 3.3, b.boots);
    }

    // Trunks: waistband trim, side stripes, shadow on the right.
    this.cel(
      () =>
        this.poly([
          [-5.4, -28.6],
          [5.4, -28.6],
          [6.4, -19.4],
          [0.9, -19.4],
          [0, -21.4],
          [-0.9, -19.4],
          [-6.4, -19.4],
        ]),
      rgba(b.trunks),
      () => {
        c.fillStyle = rgba(b.trunksDark);
        c.fillRect(2.6, -30, 5, 12);
        c.fillStyle = rgba(b.trim);
        c.fillRect(-7, -28.6, 14, 1.9);
        c.fillRect(-5.9, -26.7, 0.9, 8);
        c.fillRect(5, -26.7, 0.9, 8);
      },
    );

    // Neck and torso.
    const top = -39 + drop;
    this.limb([{ x: 0, y: top + 1 }, { x: 0, y: top - 2 }], [3], skinC, skinS);
    this.cel(
      () =>
        this.poly([
          [-7, top + 1.4],
          [-3, top],
          [3, top],
          [7, top + 1.4],
          [6.2, top + 6],
          [5, top + 10.6],
          [-5, top + 10.6],
          [-6.2, top + 6],
        ]),
      skinC,
      () => {
        c.fillStyle = skinS;
        c.fillRect(3.4, top - 1, 5, 13);
        c.strokeStyle = rgba(shade(skin, 0.6), 0.9);
        c.lineWidth = 0.4;
        c.beginPath();
        // Chest.
        c.moveTo(-4.4, top + 4.6);
        c.quadraticCurveTo(-2.2, top + 5.8, -0.4, top + 4.4);
        c.moveTo(4.4, top + 4.6);
        c.quadraticCurveTo(2.2, top + 5.8, 0.4, top + 4.4);
        // Abs.
        c.moveTo(0, top + 5.4);
        c.lineTo(0, top + 10);
        for (const ay of [7, 8.7]) {
          c.moveTo(-2.2, top + ay);
          c.lineTo(-0.6, top + ay);
          c.moveTo(0.6, top + ay);
          c.lineTo(2.2, top + ay);
        }
        c.stroke();
        c.fillStyle = "rgba(255,255,255,0.28)";
        c.beginPath();
        c.ellipse(-4, top + 2, 1.6, 0.7, 0.2, 0, Math.PI * 2);
        c.fill();
      },
    );

    this.boxerHead(b, top - 1.6, mood);

    // Arms and gloves, in front of the body.
    for (const side of [-1, 1] as const) {
      const s = { x: side * BOXER_SHOULDER, y: BOXER_SHOULDER_Y + drop };
      const hand = side === 1 ? p.right : p.left;
      const elbow = bend(s, hand, side);
      this.limb([s, elbow, hand], [3.5, 3.1], skinC, skinS);
      this.frontGlove(hand, elbow, b.trunks);
    }
    c.restore();
  }

  /** Head from the front; `chin` is the y of the chin. */
  private boxerHead(b: Boxer, chin: number, mood: "win" | "lose") {
    const c = this.ctx;
    const skin = b.skin;
    const Y = (y: number) => chin + y; // measured up from the chin

    // Ears, behind the face.
    for (const side of [-1, 1]) {
      this.cel(() => {
        c.beginPath();
        c.ellipse(side * 4.4, Y(-5.6), 0.9, 1.4, 0, 0, Math.PI * 2);
      }, rgba(shade(skin, side === 1 ? 0.74 : 1)));
    }

    const face = () => {
      c.beginPath();
      c.moveTo(0, Y(-10.8));
      c.bezierCurveTo(2.6, Y(-10.8), 4.4, Y(-9), 4.4, Y(-6.2));
      c.bezierCurveTo(4.4, Y(-3.2), 2.8, Y(-0.2), 0, Y(0));
      c.bezierCurveTo(-2.8, Y(-0.2), -4.4, Y(-3.2), -4.4, Y(-6.2));
      c.bezierCurveTo(-4.4, Y(-9), -2.6, Y(-10.8), 0, Y(-10.8));
      c.closePath();
    };
    this.cel(face, rgba(skin), () => {
      c.fillStyle = rgba(shade(skin, 0.74));
      c.fillRect(2.3, Y(-12), 3, 13);
    });

    // Hair: spiky for red, a tight crop for blue.
    const hair: readonly (readonly [number, number])[] = b.spiky
      ? [
          [-4.7, -6.4],
          [-5.8, -9.8],
          [-3.9, -9.4],
          [-3.8, -12.8],
          [-1.9, -10.8],
          [-0.4, -14],
          [0.9, -11],
          [2.7, -13.4],
          [3.1, -10.2],
          [5.2, -11.6],
          [4.5, -8.6],
          [5.3, -6.6],
          [4, -7.8],
          [2, -8.4],
          [0.6, -7.6],
          [-1.2, -8.5],
          [-3, -7.8],
          [-4.2, -8.2],
        ]
      : [
          [-4.6, -6.6],
          [-4.5, -9.6],
          [-2.8, -11.6],
          [0, -12.2],
          [2.8, -11.6],
          [4.5, -9.6],
          [4.6, -6.6],
          [3.6, -8.2],
          [1.2, -8.8],
          [-1.2, -8.8],
          [-3.6, -8.2],
        ];
    this.cel(() => this.poly(hair.map(([x, y]) => [x, Y(y)] as const)), rgba(b.hair));

    // Brows: proud for the winner, sagging for the loser.
    c.fillStyle = rgba(shade(b.hair, 0.8));
    const inner = mood === "win" ? -7.4 : -6.6;
    const outer = mood === "win" ? -7 : -7.3;
    for (const side of [-1, 1]) {
      this.poly([
        [side * 0.7, Y(inner)],
        [side * 3, Y(outer)],
        [side * 3, Y(outer + 0.5)],
        [side * 0.7, Y(inner + 0.5)],
      ]);
      c.fill();
    }

    // Eyes: sharp and bright for the winner, cast down for the loser.
    c.strokeStyle = INK;
    c.lineCap = "round";
    for (const side of [-1, 1]) {
      if (mood === "lose") {
        c.lineWidth = 0.6;
        c.beginPath();
        c.moveTo(side * 0.9, Y(-5.4));
        c.quadraticCurveTo(side * 1.9, Y(-4.8), side * 2.9, Y(-5.4));
        c.stroke();
      } else {
        c.fillStyle = INK;
        this.poly([
          [side * 0.8, Y(-6)],
          [side * 2.9, Y(-6.2)],
          [side * 2.7, Y(-5.1)],
          [side * 1, Y(-5)],
        ]);
        c.fill();
        c.fillStyle = "#fff";
        c.beginPath();
        c.arc(side * 1.7, Y(-5.7), 0.3, 0, Math.PI * 2);
        c.fill();
      }
    }

    // Nose, then a grin or a frown.
    c.strokeStyle = rgba(shade(skin, 0.55));
    c.lineWidth = 0.45;
    c.beginPath();
    c.moveTo(0.3, Y(-4.6));
    c.lineTo(0.6, Y(-3.4));
    c.lineTo(-0.2, Y(-3.3));
    c.stroke();
    c.strokeStyle = INK;
    c.beginPath();
    if (mood === "win") {
      c.moveTo(-1.7, Y(-2.1));
      c.quadraticCurveTo(0, Y(-0.6), 1.7, Y(-2.1));
    } else {
      c.moveTo(-1.3, Y(-1.4));
      c.quadraticCurveTo(0, Y(-2.2), 1.3, Y(-1.4));
    }
    c.stroke();
  }

  private referee(p: Pose, foot: number) {
    const c = this.ctx;
    const shirt: RGB = [226, 226, 232];
    const pants: RGB = [26, 26, 32];
    const skin: RGB = [200, 154, 120];

    this.shadowAt(p.x, foot, 8);
    c.save();
    c.translate(p.x, foot);

    // Trousers and shoes.
    const pc = rgba(pants);
    const ps = rgba(shade(pants, 0.5));
    for (const side of [-1, 1] as const) {
      this.limb(
        [
          { x: side * 1.9, y: -20 },
          { x: side * 2, y: -10 },
          { x: side * 2.1, y: -2 },
        ],
        [3.8, 3.2],
        pc,
        ps,
      );
      this.cel(() => {
        c.beginPath();
        c.roundRect(side * 2.1 - 2.4, -2.4, 4.8, 2.4, 1);
      }, "#121216");
    }

    // Shirt, belt and bow tie.
    this.cel(
      () =>
        this.poly([
          [-5, -35.6],
          [-1.4, -36.4],
          [1.4, -36.4],
          [5, -35.6],
          [5.2, -20],
          [-5.2, -20],
        ]),
      rgba(shirt),
      () => {
        c.fillStyle = rgba(shade(shirt, 0.78));
        c.fillRect(2.6, -37, 3, 18);
        c.fillStyle = pc;
        c.fillRect(-6, -22, 12, 2.2);
      },
    );
    this.limb([{ x: 0, y: -35.4 }, { x: 0, y: -37.8 }], [2.6], rgba(skin), rgba(shade(skin, 0.75)));
    c.fillStyle = INK;
    for (const side of [-1, 1]) {
      this.poly([
        [0, -35.2],
        [side * 2.2, -36.2],
        [side * 2.2, -34.2],
      ]);
      c.fill();
    }

    // Head with short grey hair.
    const hy = -42;
    this.cel(
      () => {
        c.beginPath();
        c.ellipse(0, hy, 3.8, 4.6, 0, 0, Math.PI * 2);
      },
      rgba(skin),
      () => {
        c.fillStyle = rgba(shade(skin, 0.75));
        c.fillRect(1.8, hy - 6, 3, 12);
        c.fillStyle = rgba([150, 150, 156]);
        c.beginPath();
        c.ellipse(0, hy - 2.6, 4.4, 2.6, 0, Math.PI, Math.PI * 2);
        c.lineTo(3.9, hy - 0.8);
        c.lineTo(3.4, hy - 2.4);
        c.lineTo(-3.4, hy - 2.4);
        c.lineTo(-3.9, hy - 0.8);
        c.fill();
        c.fillStyle = INK;
        c.fillRect(-1.9, hy - 0.4, 1, 0.8);
        c.fillRect(0.9, hy - 0.4, 1, 0.8);
        c.fillRect(-0.8, hy + 2.4, 1.6, 0.4);
      },
    );

    // Arms reaching out to each boxer's wrist, with a fist around it.
    for (const side of [-1, 1] as const) {
      const s = { x: side * REF_SHOULDER, y: REF_SHOULDER_Y };
      const hand = side === 1 ? p.right : p.left;
      const low = hand.y > s.y; // the arm to the loser reaches down
      this.limb([s, bend(s, hand, side, low), hand], [2.8, 2.4], rgba(skin), rgba(shade(skin, 0.74)));
      this.cel(
        () => {
          c.beginPath();
          c.ellipse(hand.x, hand.y, 1.8, 2, 0, 0, Math.PI * 2);
        },
        rgba(skin),
        () => {
          c.fillStyle = rgba(shade(skin, 0.74));
          c.fillRect(hand.x + 0.4, hand.y - 3, 3, 6);
        },
      );
    }
    c.restore();
  }
}
