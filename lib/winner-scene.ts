import { BoxingRing } from "@/lib/boxing-ring";

// ─────────────────────────────────────────────────────────────────────────────
// After the bell: the same red and blue boxers and referee as the ring under
// the hero, posed for the decision. The referee stands in the middle and lifts
// blue's glove; red stands beside him with his head down. A still frame on a
// transparent background, with a pool of light on the canvas under them.
// ─────────────────────────────────────────────────────────────────────────────

export class WinnerScene extends BoxingRing {
  /** Warm spotlight behind them: on for the dark theme, off on a light page. */
  spotlight = true;

  protected layout() {
    this.cx = Math.round(this.w / 2);
    this.floorY = this.h - 4;
    this.depth = 4;
  }

  private stage() {
    const { cx, red, blue, ref } = this;
    const foot = this.footY();

    // Loser, facing the middle: shoulders dropped, gloves low.
    red.x = cx - 24;
    red.mood = "lose";
    red.crouch = 2;
    red.head = 0.8;
    red.lead = { x: 6, y: -24 };
    red.rear = { x: 3, y: -23 };

    // Winner, facing the middle: lead glove up, rear glove relaxed.
    blue.x = cx + 16;
    blue.mood = "win";
    blue.lead = { x: 7, y: -50.5 };
    blue.rear = { x: 5, y: -31 };

    // Referee in the middle, facing the winner, holding his wrist: a little
    // below the glove, along the forearm.
    ref.x = cx;
    ref.face = 1;
    const shoulder = { x: 2, y: -36 };
    const elbow = this.elbow(shoulder, blue.lead, false);
    const fx = elbow.x - blue.lead.x;
    const fy = elbow.y - blue.lead.y;
    const len = Math.hypot(fx, fy) || 1;
    const wristX = blue.x - (blue.lead.x + (fx / len) * 3.6); // blue faces left
    const wristY = foot + blue.lead.y + (fy / len) * 3.6;
    const refFoot = foot - this.depth * 0.35;
    ref.raise = { x: wristX - ref.x, y: wristY - refFoot };
  }

  draw() {
    const c = this.ctx;
    const { cx, w, h } = this;
    const foot = this.footY();
    this.stage();

    c.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    c.clearRect(0, 0, w, h);

    // Soft spotlight behind them, and the lit canvas under their feet.
    if (this.spotlight) {
      const glow = c.createRadialGradient(cx, foot - 28, 2, cx, foot - 28, 42);
      glow.addColorStop(0, "rgba(255,232,190,0.16)");
      glow.addColorStop(1, "rgba(255,232,190,0)");
      c.fillStyle = glow;
      c.fillRect(0, 0, w, h);
    }

    c.save();
    c.translate(cx, foot);
    c.scale(1, 0.12);
    const mat = c.createRadialGradient(0, 0, 4, 0, 0, 56);
    mat.addColorStop(0, "rgba(196,196,194,0.85)");
    mat.addColorStop(0.7, "rgba(196,196,194,0.45)");
    mat.addColorStop(1, "rgba(196,196,194,0)");
    c.fillStyle = mat;
    c.beginPath();
    c.arc(0, 0, 56, 0, Math.PI * 2);
    c.fill();
    c.restore();

    this.drawBoxer(this.red);
    this.drawBoxer(this.blue);
    this.drawReferee();
  }
}
