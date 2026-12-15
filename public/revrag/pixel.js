// Pixel scenes, drawn live in one violet ink ramp plus three Christmas colours: gold, red and a little green.
// Every scene is a small grid of palette numbers, blown up with image-rendering: pixelated.
(() => {
  const INK = ['#130430', '#250a63', '#3a139c', '#5220cc', '#7f5ae2', '#ab93ee', '#d8cdf8', '#fefefe', // 0-7 violet, dark to white
    '#b56a14', '#ffc23d', '#fff1b5', // 8-10 gold
    '#8e0f2e', '#e2294b', // 11-12 red
    '#0c5238', '#25a06d', // 13-14 green
    '#1c074a', '#300f80', '#4619b4', '#693dd7', '#9576e9', '#c2b0f6', '#ebe6fb']; // 15-21 half steps between the violets, for smoother skies
  const RAMP = [0, 15, 1, 16, 2, 17, 3, 18, 4, 19, 5, 20, 6, 21, 7], CLEAR = 255;
  const LUT = new Uint32Array(INK.map((h) => { const n = parseInt(h.slice(1), 16); return (255 << 24 | (n & 255) << 16 | (n >> 8 & 255) << 8 | n >> 16) >>> 0; }));
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + .5) / 16);
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const hash = (x, y = 0) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  const noise = (x, y = 0) => {
    const i = Math.floor(x), j = Math.floor(y), u = smooth(0, 1, x - i), v = smooth(0, 1, y - j);
    return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v;
  };
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  class Art {
    constructor(canvas, cell, scene, state = {}) {
      Object.assign(this, { canvas, cell, scene, state, g: canvas.getContext('2d'), seen: false, last: 0, t: 0 });
      new ResizeObserver(() => this.size()).observe(canvas.parentElement);
      new IntersectionObserver(([e]) => { this.seen = e.isIntersecting; if (this.seen) this.kick(); }).observe(canvas);
      this.size();
    }
    size() {
      const box = this.canvas.parentElement, C = typeof this.cell === 'function' ? this.cell() : this.cell;
      const w = Math.ceil(box.clientWidth / C), h = Math.ceil(box.clientHeight / C);
      if (!w || !h || (w === this.w && h === this.h && C === this.C)) return;
      Object.assign(this, { w, h, C, buf: new Uint8Array(w * h) });
      this.canvas.width = w; this.canvas.height = h;
      this.canvas.style.width = w * C + 'px'; this.canvas.style.height = h * C + 'px';
      this.img = this.g.createImageData(w, h); this.out = new Uint32Array(this.img.data.buffer);
      this.scene.paint?.(this); this.bg = this.buf.slice(); this.draw();
    }
    kick() { if (!this.raf) this.raf = requestAnimationFrame((n) => this.tick(n)); }
    tick(now) {
      this.raf = 0;
      if (now - this.last > 78) { this.t += Math.min(.12, (now - this.last) / 1000); this.last = now; this.draw(); } // about 12 frames a second, like old games
      if (this.seen && !calm) this.kick();
    }
    draw() { if (!this.buf) return; this.buf.set(this.bg); this.scene.frame?.(this, this.t); const { buf, out } = this; for (let i = 0; i < buf.length; i++) out[i] = LUT[buf[i]]; this.g.putImageData(this.img, 0, 0); }
    p(x, y, c) { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.buf[y * this.w + x] = c; }
    get(x, y) { x = clamp(x | 0, 0, this.w - 1); y = clamp(y | 0, 0, this.h - 1); return this.buf[y * this.w + x]; }
    r(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.p(x + i, y + j, c); }
    d(x, y) { return BAYER[(y & 3) * 4 + (x & 3)]; }
    lum(x, y, l) { this.p(x, y, RAMP[clamp(Math.floor(l * 14 + this.d(x, y)), 0, 14)]); }
    mix(x, y, c, amount) { if (amount > this.d(x | 0, y | 0)) this.p(x, y, c); } // dithered tint
    line(x0, y0, x1, y1, c) { const n = Math.max(1, Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let i = 0; i <= n; i++) this.p(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), c); }
    disc(cx, cy, r, c) { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + r * .6) this.p(cx + x, cy + y, c); }
    art(x, y, rows, map) { rows.forEach((row, j) => [...row].forEach((ch, i) => { if (map[ch] !== undefined) this.p(x + i, y + j, map[ch]); })); }
  }

  /* things that appear in more than one scene */
  function sky(a, to, { top, low, gx, gy, glow, spread, streak = .16, hold = 1 }) {
    for (let y = 0; y < to; y++) for (let x = 0; x < a.w; x++) {
      const v = y / to, r = Math.hypot((x - gx) * .62, y - gy);
      let l = top + (low - top) * smooth(.3, 1, v) + glow * Math.exp(-r / spread);
      const s = noise(x / 26 + y * .7, Math.floor(y / 2) * .83);
      l += smooth(.66, .8, s) * streak * smooth(.2, .9, v) * (.2 + .8 * x / a.w);
      if (hold < 1) l = Math.min(l, a.w * a.C < 821 ? hold + smooth(.68, .9, v) * .55 : hold + smooth(.5, .86, x / a.w + (noise(x / 16, y / 7) - .5) * .12 + (v - .5) * .12) + smooth(.8, 1, v) * .4); // keeps the sky dark enough behind the headline
      a.lum(x, y, l);
    }
  }
  function pine(a, x, base, h, body, snow) {
    const tier = Math.max(4, Math.round(h / 4));
    for (let i = 0; i < h; i++) {
      const half = Math.round((i / h * .62 + (i % tier) / tier * .38) * h * .34), y = base - h + i;
      for (let j = -half; j <= half; j++) a.p(x + j, y, snow !== undefined && (i % tier) < 2 && j < half * .3 && (i + j) % 3 ? snow : body);
    }
    a.r(x - 1, base, 2, 2, body);
  }
  function house(a, x, base, w, h, wall = 1) {
    a.r(x, base - h, w, h, wall); const rise = Math.ceil(w / 3);
    for (let i = 0; i <= rise; i++) { const inset = Math.round(i * w / 2 / rise); a.r(x - 1 + inset, base - h - i, w + 2 - inset * 2, 1, i > rise - 2 ? 7 : 6); }
    a.r(x + w - 4, base - h - rise, 2, rise - 1, wall);
    for (let i = 2; i + 2 < w; i += 5) a.r(x + i, base - h + 2, 2, 2, 9);
    a.r(x + (w >> 1) - 1, base - 3, 2, 3, 8);
  }
  const FIR = [9, 12, 10];
  function xmas(a, x, base, h, t) {
    pine(a, x, base, h, 13, 6);
    for (let i = 5; i < h - 1; i += 3) { const half = i * .24; for (let k = -1; k <= 1; k++) { const s = (i + k * 2 + Math.floor(t * 1.6 + hash(i, k) * 3)) % 4; if (s > 0 && Math.abs(k) * 3 <= half) a.p(x + k * Math.max(2, half | 0), base - h + i, FIR[(i + k + 3) % 3]); } }
    a.art(x - 2, base - h - 4, ['..a..', '.aba.', 'abbba', '.aba.', '.a.a.'], { a: 9, b: 10 });
  }
  const BOLT = ['..aa', '.aa.', 'aaaa', '..aa', '.aa.', '.a..'];
  // One train. `lit` holds a true or false per carriage; carriage 0 is the last one, on the far left, so they run in the same order as the tabs.
  function train(a, nose, deck, unit, lit, t, pick, moving) {
    const hi = Math.max(8, Math.round(unit * .42)), y = deck - hi - 2, gap = 2, wheel = (x, w) => { for (let i = 3; i < w - 3; i += Math.max(5, w >> 2)) { a.r(x + i, deck - 2, 3, 2, 0); if (moving && (Math.floor(t * 12) + i) % 2) a.p(x + i + 1, deck - 2, 5); } };
    const E = nose - unit; // engine
    a.r(E, y, unit - 4, hi, 12); a.r(E + unit - 4, y + 3, 2, hi - 3, 12); a.r(E + unit - 2, y + 5, 2, hi - 5, 11);
    a.r(E, y + hi - 3, unit - 1, 1, 10); a.r(E, y + hi - 1, unit, 1, 11); a.r(E - 1, y - 1, unit - 2, 1, 7); a.r(E + 1, y - 2, unit - 8, 1, 7);
    a.r(E + unit - 8, y + 2, 4, Math.max(3, hi * .36 | 0), 10); wheel(E, unit);
    a.art(E + Math.max(3, unit * .3 | 0), y + Math.max(1, (hi - 9) >> 1), BOLT, { a: 7 });
    a.line(E + 4, y - 3, E + 8, y - 7, 1); a.line(E + 8, y - 7, E + 12, y - 3, 1); a.r(E + 5, y - 8, 7, 1, 1); // pantograph
    if (moving && Math.floor(t * 9) % 3 === 0) { a.p(E + 8, y - 9, 10); a.p(E + 7, y - 10, 9); }
    for (let i = 1; i < unit * 1.7; i++) for (let j = -i / 4; j <= i / 4; j++) a.mix(nose + i, y + hi - 4 + j, i < unit * .5 ? 10 : 9, .62 * (1 - i / (unit * 1.7))); // headlight
    lit.forEach((on, k) => {
      const x = E - (lit.length - k) * (unit + gap);
      a.r(x + unit, deck - 4, gap, 1, 0);
      a.r(x, y + 1, unit, hi - 1, on ? 12 : 1); a.r(x, y + hi - 1, unit, 1, on ? 11 : 0); a.r(x, y + hi - 3, unit, 1, on ? 10 : 2);
      a.r(x - 1, y, unit + 2, 1, 7); a.r(x + 1, y - 1, unit - 2, 1, 7);
      const n = Math.max(2, Math.floor((unit - 4) / 7)), step = (unit - 3) / n, tall = Math.max(2, hi * .36 | 0);
      for (let i = 0; i < n; i++) { const wx = Math.round(x + 2 + i * step); a.r(wx, y + 3, Math.max(2, step - 3 | 0), tall, on ? 9 : 0); if (on) a.r(wx, y + 3, Math.max(2, step - 3 | 0), 1, 10); }
      wheel(x, unit);
      if (on) for (let i = -2; i < unit + 2; i++) for (let j = 0; j < 5; j++) a.mix(x + i, deck + j, 9, .34 - j * .07);
      if (pick === k) { const b = Math.floor(t * 2.5) % 2; a.art(x + (unit >> 1) - 3, y - 11 - b, ['aaaaaaa', '.aaaaa.', '..aaa..', '...a...'], { a: on ? 9 : 12 }); }
    });
  }
  function snow(a, t, n, floor, soft, dim = 4) { // `soft` dims the flakes that pass behind words
    for (let i = 0; i < n; i++) {
      const s = .5 + hash(i, 1), y = (hash(i, 2) * floor + t * 9 * s) % floor, x = (hash(i, 3) * a.w + Math.sin(t * .6 + i) * 4 + t * 2.4 * s) % a.w;
      a.p(x, y, soft && (x < a.w * .56 || y * a.C < 100) && y < soft ? dim : 7);
    }
  }

  /* hero and closing scene: the valley, the viaduct and the train home */
  const valley = (night) => ({
    paint(a) {
      const { w, h, C } = a, k = (px) => Math.round(px / C), small = w * C < 821;
      const deck = a.deck = h - k(night ? 150 : small ? 222 : 236), lake = a.lake = deck + k(night ? 78 : 96), vx = a.vx = Math.round(w * (small ? .8 : .845));
      sky(a, lake, night ? { top: .13, low: .36, gx: w * .6, gy: deck - k(60), glow: .22, spread: k(150), streak: .06 } : { top: .4, low: .7, gx: w * .74, gy: deck - k(46), glow: .62, spread: k(small ? 120 : 190), hold: .43 });
      if (night) { const mx = Math.round(w * (small ? .56 : .62)), my = k(small ? 372 : 84); for (let y = -k(90); y < k(90); y++) for (let x = -k(90); x < k(90); x++) { const r = Math.hypot(x, y) / k(90); if (r < 1) a.mix(mx + x, my + y, 3, (1 - r) ** 2 * .9); } a.disc(mx, my, k(22), 7); a.r(mx - k(10), my - k(4), 3, 2, 6); a.r(mx + k(4), my + k(6), 2, 2, 6); }
      for (let i = 0; i < w / 5; i++) { const x = hash(i, 7) * w | 0, y = hash(i, 8) * deck * .62 | 0; if (night || y < deck * .4) a.p(x, y, night && (x > w * .56 || y > k(330)) && !(small && y < k(330)) ? 6 : night ? 3 : 4); }
      for (let x = 0; x < w; x++) { // far range with snow caps, then nearer hills
        const lift = night ? .8 : .5 + .75 * smooth(.5, .8, x / w), m = deck - k(26) - k(150) * lift * (noise(x * C / 150, 3) * .72 + noise(x * C / 46, 5) * .28) ** 1.35;
        for (let y = Math.max(0, m | 0); y < lake; y++) { const cap = k(26) * (.5 + noise(x * C / 22, 9)), side = noise(x * C / 60 + y * .12, 2); a.lum(x, y, (y - m < cap ? (side > .5 ? .93 : .74) : .56 + .12 * side) * (night ? .5 : .72 + .28 * smooth(.45, .75, x / w))); }
        const n = deck - k(8) - k(34) * noise(x * C / 190 + 4, 6);
        for (let y = n | 0; y < lake; y++) a.lum(x, y, (night ? .16 : .4) + .2 * smooth(n, lake, y) * (night ? .5 : 1));
      }
      for (let i = 0; i < w / 7; i++) { const x = i * 7 + hash(i, 4) * 5 | 0; pine(a, x, deck + k(10 + hash(i, 6) * 26), k(26 + hash(i, 5) * 26), night ? 1 : 2, night ? 3 : 4); }
      const hill = k(small ? 100 : 206), span = k(small ? 130 : night ? 380 : 300); a.hillTop = deck - Math.round(hill * .55); // the village on its hill
      for (let x = vx - span; x < w; x++) { const u = (x - vx) / span, y0 = Math.round(deck + k(30) - hill * 1.0 * Math.exp(-u * u * 3.2)); for (let y = y0; y < lake; y++) a.lum(x, y, y - y0 < 2 ? (night ? .72 : 1) : (night ? .4 : .8) - (night ? .2 : .3) * smooth(y0, lake, y)); }
      const base = (x) => Math.round(deck + k(30) - hill * Math.exp(-(((x - vx) / span) ** 2) * 3.2)) + 2; a.base = base;
      for (const [dx, hw, hh] of small ? [[-74, 40, 24], [32, 44, 28]] : [...(night ? [[-330, 44, 26], [-256, 52, 30]] : []), [-178, 52, 30], [-112, 60, 38], [50, 64, 40], [128, 52, 32]]) { const x = vx + k(dx); house(a, x, Math.max(base(x), base(x + k(hw))) + 1, Math.max(8, k(hw)), Math.max(6, k(hh)), night ? 0 : 2); }
      for (let y = lake; y < h; y++) for (let x = 0; x < w; x++) a.lum(x, y, (night ? .1 : .52) + .1 * noise(x / 18, y * .9)); // the lake
      const bay = k(96), arch = bay - k(20); // viaduct
      const stone = night ? 0 : 1;
      a.r(0, deck, w, k(16), stone); a.r(0, deck, w, 1, 7); a.r(0, deck + k(16), w, 1, night ? 1 : 2);
      for (let x = -(bay >> 1); x < w; x += bay) {
        a.r(x, deck, bay - arch, lake - deck + 1, stone); a.r(x, deck + k(16), 1, lake - deck - k(16), night ? 1 : 3);
        for (let i = 0; i < arch; i++) { const u = (i + .5) / arch * 2 - 1, drop = Math.round((1 - Math.sqrt(1 - u * u)) * arch * .5); a.r(x + bay - arch + i, deck + k(16), 1, Math.min(drop, lake - deck - k(16)), stone); }
      }
      a.bay = bay;
      const edge = night ? 0 : 0; // dark pines at both ends frame the view
      for (const [f, s] of small ? [[-.01, 120], [.07, 84], [1, 110]] : [[-.005, 190], [.026, 150], [.055, 112], [.083, 84], [.945, 120], [.972, 168], [1, 208]]) pine(a, Math.round(f * w), lake + k(8), k(s), edge, night ? 2 : 3);
      a.r(0, lake, w, 1, night ? 2 : 6);
    },
    frame(a, t) {
      const { w, h, C, deck, lake, state: s } = a, k = (px) => Math.round(px / C), small = w * C < 821;
      xmas(a, a.vx, a.base(a.vx), k(small ? 60 : 104), t);
      for (let x = -(a.bay >> 1); x < w; x += a.bay * 2) { // line posts with fairy lights strung between them
        const top = deck - k(small ? 76 : 116); a.r(x + 1, top, 1, deck - top, night ? 2 : 1);
        for (let i = 0; i < a.bay * 2; i++) { const u = i / a.bay / 2, y = top + 1 + Math.round(4 * u * (1 - u) * k(small ? 14 : 22)); a.p(x + 1 + i, y, night ? 2 : 1); if (i % 4 === 2) { const c = (i >> 2) % 3, on = (Math.floor(t * 1.2) + (i >> 2)) % 3; a.p(x + 1 + i, y + 1, on ? [9, 12, 14][c] : [8, 11, 13][c]); } }
      }
      const unit = a.unit = small ? Math.floor(w * .9 / 6.45) : night ? 32 : clamp(Math.floor(w * .74 / 6.2), 26, 46), home = small ? w - 3 : night ? Math.round(w * .7) : Math.round(w * .05) + unit * 6 + 10 + k(96);
      const off = s.off ?? 0, nose = Math.round(home + off * w);
      train(a, nose, deck, unit, s.lit, t, off === 0 ? s.pick : -1, s.moving);
      for (let y = lake + 1; y < h; y++) for (let x = 0; x < w; x++) { // the lake mirrors whatever is above it
        const n = noise(x / 13 + Math.floor(t * 1.5) * .4, y * 1.7); if (n < .34) continue;
        let c = a.get(x + Math.round((n - .5) * 5), lake - (y - lake) * 1.75); if (c > 14) c -= 14; a.p(x, y, c < 8 ? Math.max(night ? 0 : 1, c - 1) : c === 12 ? 11 : c === 10 ? 9 : c === 9 && n < .5 ? 8 : c);
      }
      snow(a, t, Math.round(w / (night ? 4 : 5)), h, deck - k(90), night ? 3 : 4);
      if (!night) for (let y = h - k(58); y < h; y++) for (let x = 0; x < w; x++) { const f = (y - (h - k(58))) / k(44) + (noise(x / 9, 11) - .5) * .55; if (f > a.d(x, y)) a.p(x, y, 7); } // snowdrift into the page
    },
  });

  /* three small cards: what the agent notices */
  const backdrop = (night) => (a) => {
    sky(a, a.h, night ? { top: .12, low: .34, gx: a.w * .8, gy: a.h * .28, glow: .2, spread: a.h * .3, streak: .05 } : { top: .55, low: .86, gx: a.w * .7, gy: a.h * .5, glow: .4, spread: a.h * .4, streak: .14 });
    for (let x = 0; x < a.w; x++) { const y0 = Math.round(a.h * .8 - 5 * noise(x / 17, 2)); for (let y = y0; y < a.h; y++) a.lum(x, y, (night ? .4 : 1) - .25 * (y - y0) / 14); }
    for (const [f, s] of [[.03, 30], [.1, 21], [.93, 34], [1, 25]]) pine(a, Math.round(f * a.w), Math.round(a.h * .86), s, night ? 0 : 2, night ? 3 : 6);
  };
  const cards = {
    screen: { paint: backdrop(false), frame(a, t) {
      const x = (a.w >> 1) - 13, y = 7, ok = a.state.on, tap = Math.floor(t * 3) % 6;
      a.r(x, y, 26, a.h - 15, 0); a.r(x + 2, y + 3, 22, a.h - 21, 7); a.r(x + 10, y + 1, 6, 1, 3);
      a.r(x + 4, y + 6, 12, 2, 2); a.r(x + 4, y + 10, 18, 1, 5); a.r(x + 4, y + 12, 14, 1, 5);
      if (ok) { a.disc(x + 13, y + 21, 5, 14); a.art(x + 10, y + 19, ['......a', '.....a.', 'a...a..', '.a.a...', '..a....'], { a: 7 }); }
      else { a.r(x + 4, y + 17, 18, 8, 12); a.art(x + 11, y + 19, ['a..a', '.aa.', '.aa.', 'a..a'], { a: 7 }); }
      a.r(x + 4, a.h - 23, 18, 5, ok ? 14 : tap % 2 && tap < 5 ? 2 : 3); a.r(x + 8, a.h - 21, 10, 1, 7);
      if (!ok) { const d = tap % 2 && tap < 5 ? 0 : 2; a.art(x + 17, a.h - 20 + d, ['a......', 'ab.....', 'abb....', 'abbb...', 'abbbb..', 'abbbbb.', 'abbaaaa', 'aa.....'], { a: 0, b: 9 }); if (!d) { a.p(x + 14, a.h - 25, 12); a.p(x + 20, a.h - 25, 12); a.p(x + 17, a.h - 27, 12); } }
      snow(a, t, 14, a.h);
    } },
    voice: { paint: backdrop(true), frame(a, t) {
      const mid = Math.round(a.h * .42), ok = a.state.on;
      for (let x = 6; x < a.w - 6; x += 3) {
        const env = Math.sin((x - 6) / (a.w - 12) * Math.PI), v = ok ? .35 + .3 * Math.sin(x * .22 - t * 2.2) : .25 + .95 * hash(x, Math.floor(t * 7)), hh = Math.max(1, Math.round(env * v * a.h * .3));
        a.r(x, mid - hh, 2, hh * 2, ok ? 14 : 12); a.r(x, mid - hh, 2, 1, ok ? 7 : 10);
      }
      snow(a, t, 14, a.h);
    } },
    face: { paint: backdrop(false), frame(a, t) {
      const x = (a.w >> 1) - 10, y = 13, ok = a.state.on, blink = Math.floor(t * 2) % 9 === 0;
      a.r(x - 3, y + 28, 26, a.h - y - 28, 12); a.r(x - 1, y + 25, 22, 4, 12); a.r(x + 1, y + 23, 18, 4, 7); a.r(x + 3, y + 25, 14, 1, 12); // scarf and coat
      a.r(x + 1, y + 3, 18, 20, 8); a.r(x + 2, y + 5, 16, 17, 9); a.r(x, y + 3, 2, 15, 0); a.r(x + 18, y + 3, 2, 15, 0); a.r(x + 1, y + 2, 18, 4, 0);
      a.r(x + 2, y - 4, 16, 6, 12); a.r(x + 5, y - 7, 11, 3, 12); a.r(x + 15, y - 8, 5, 4, 7); a.r(x, y, 20, 3, 7); // hat
      for (const ex of [6, 12]) a.r(x + ex, y + (blink ? 12 : 11), 2, blink ? 1 : 3, 0);
      if (ok) { a.r(x + 6, y + 17, 8, 1, 0); a.r(x + 7, y + 18, 6, 2, 7); a.p(x + 5, y + 16, 0); a.p(x + 14, y + 16, 0); a.r(x + 3, y + 15, 2, 1, 12); a.r(x + 15, y + 15, 2, 1, 12); }
      else { a.r(x + 7, y + 17, 6, 1, 0); a.p(x + 6, y + 18, 0); a.p(x + 13, y + 18, 0); a.line(x + 5, y + 9, x + 7, y + 8, 0); a.line(x + 12, y + 8, x + 14, y + 9, 0); }
      const c = ok ? 14 : 12, [l, r, u, b] = [x - 7, x + 26, 3, y + 30]; // camera corners
      for (const [cx, cy, sx, sy] of [[l, u, 1, 1], [r, u, -1, 1], [l, b, 1, -1], [r, b, -1, -1]]) for (let i = 0; i < 6; i++) { a.p(cx + i * sx, cy, c); a.p(cx, cy + i * sy, c); }
      snow(a, t, 12, a.h);
    } },
  };
  const room = { paint(a) { // behind the demo window: evening, seen from a hillside
    backdrop(true)(a); const n = Math.round(a.w / 9);
    for (let i = 0; i < n; i++) pine(a, i * 9 + hash(i, 2) * 6 | 0, Math.round(a.h * .9 + hash(i, 3) * 5), 12 + hash(i, 4) * 24 | 0, i % 3 ? 1 : 0, 3);
    for (const f of [.14, .8]) house(a, Math.round(a.w * f), Math.round(a.h * .9), 14, 10, 0);
  }, frame(a, t) { snow(a, t, 46, a.h); } };
  const night = { // above the language stars; the picked star lights the sky around it
    paint(a) { for (let y = 0; y < a.h; y++) for (let x = 0; x < a.w; x++) a.lum(x, y, .24 + .26 * smooth(.2, 1, y / a.h) + smooth(.66, .8, noise(x / 24, Math.floor(y / 2) * .8)) * .07); for (let i = 0; i < a.w / 6; i++) a.p(hash(i, 3) * a.w, hash(i, 4) * a.h * .7, 5); },
    frame(a, t) {
      const { gx, gy } = a.state, R = 190 / a.C, k = (px) => Math.round(px / a.C);
      if (gx) for (let y = Math.max(0, gy / a.C - R | 0); y < Math.min(a.h, gy / a.C + R); y++) for (let x = Math.max(0, gx / a.C - R | 0); x < Math.min(a.w, gx / a.C + R); x++) { const r = Math.hypot(x - gx / a.C, y - gy / a.C) / R; if (r < 1) { const f = (1 - r) ** 2; const c = a.get(x, y); if (f > .3 && f * .75 > a.d(x, y)) a.p(x, y, 9); else if (f * 1.5 > a.d(x, y)) a.p(x, y, Math.min(6, (c > 14 ? c - 14 : c) + 2)); } }
      snow(a, t, Math.round(a.w / 7), a.h);
      for (let y = a.h - k(64); y < a.h; y++) for (let x = 0; x < a.w; x++) if ((y - (a.h - k(64))) / k(50) + (noise(x / 10, 4) - .5) * .6 > a.d(x, y)) a.p(x, y, 7);
    },
  };
  /* the follow-up line: four stops and one small train */
  const stops = { paint(a) {
    sky(a, a.h, { top: .6, low: .9, gx: a.w * .5, gy: a.h * .7, glow: .2, spread: a.h * .6, streak: .12 });
    const g = a.ground = a.h - 12;
    for (let x = 0; x < a.w; x++) { const y0 = g - 9 - 12 * noise(x / 34, 1); for (let y = y0 | 0; y < g; y++) a.lum(x, y, .62 + .1 * noise(x / 9, y)); }
    for (let i = 0; i < a.w / 12; i++) pine(a, i * 12 + hash(i, 1) * 9 | 0, g, 10 + hash(i, 2) * 13 | 0, i % 3 ? 4 : 3, 7);
    a.r(0, g, a.w, a.h - g, 7); a.r(0, g + 3, a.w, 1, 1); for (let x = 0; x < a.w; x += 4) a.r(x, g + 4, 2, 1, 2);
    for (let i = 0; i < 4; i++) { const x = stops.x(a, i); a.r(x - 12, g - 2, 24, 5, 2); a.r(x - 12, g - 2, 24, 1, 7); a.r(x - 9, g - 15, 18, 13, 1); a.r(x - 11, g - 17, 22, 2, 7); a.r(x - 9, g - 18, 18, 1, 7); }
  }, x: (a, i) => Math.round(a.w * (i + .5) / 4), frame(a, t) {
    const g = a.ground, s = a.state, icon = [['aaaaa', 'abbba', 'abbba', 'abbba', 'abbba', 'aaaaa', 'aabaa'], ['aa.....', 'aaa....', 'aa.....', '.a.....', '.aa..a.', '..aaaaa', '....aa.'], ['.aaaaa.', 'aabbbaa', 'aaaaaaa', 'aabbaaa', '.aaaaa.', '.aa....', '.a.....'], ['aaaaa', 'abbba', 'abbca', 'acbca', 'abcba', 'aaaaa', 'aabaa']];
    for (let i = 0; i < 4; i++) a.art(stops.x(a, i) - (i === 1 || i === 2 ? 3 : 2), g - 12, icon[i], i === s.at ? { a: 10, b: 8, c: 14 } : { a: 5, b: 2, c: 5 });
    const to = stops.x(a, s.at) + 14; s.x ??= to; const d = to - s.x; s.x = calm || Math.abs(d) < 2 ? to : s.x + Math.sign(d) * Math.min(Math.abs(d), 2 + Math.abs(d) * .07);
    if (d < -a.w * .5) s.x = -4; // last stop back to the first: come in again from the left
    train(a, Math.round(s.x), g + 3, 20, [true], t, -1, Math.abs(d) > 2); snow(a, t, Math.round(a.w / 9), g);
  } };
  const wreath = { paint(a) { a.buf.fill(CLEAR); }, frame(a, t) {
    const c = a.w / 2, R = a.w * .34;
    for (let y = 0; y < a.h; y++) for (let x = 0; x < a.w; x++) { const dx = x + .5 - c, dy = y + .5 - c, n = noise(x / 2.2, y / 2.2), r = Math.abs(Math.hypot(dx, dy) - R + (n - .5) * 4); if (r < 5.4) a.p(x, y, n > .56 ? 14 : r < 2.4 || n > .4 ? 13 : 0); if (r < 5 && hash(x, y) > .965) a.p(x, y, 7); }
    for (let i = 0; i < 14; i++) { const A = i / 14 * 6.283 + .2, on = (Math.floor(t * 1.4) + i) % 3; a.r(c + Math.cos(A) * R - 1, c + Math.sin(A) * R - 1, 2, 2, i % 2 ? (on ? 12 : 11) : (on ? 10 : 8)); }
    a.art(Math.round(c) - 7, Math.round(c + R) - 4, ['.aaa.....aaa.', 'aabba...abbaa', 'abbbba.abbbba', 'abbbbcccbbbba', 'aabba.c.abbaa', '.aaa.aca.aaa.', '....aa.aa....', '...aa...aa...', '..aa.....aa..'], { a: 11, b: 12, c: 12 });
  } };
  // a folded paper star, as a small canvas of its own
  function star(canvas, [light, dark]) {
    const n = canvas.width, g = canvas.getContext('2d'), c = n / 2, R = n * .5, r = R * .47;
    const pts = Array.from({ length: 10 }, (_, i) => { const A = i * Math.PI / 5, q = i % 2 ? r : R; return [c + q * Math.sin(A), c * 1.04 - q * Math.cos(A)]; });
    const inside = (x, y, A, B) => { const s = (p, q) => (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]), o = [c, c * 1.04], d = [s(o, A), s(A, B), s(B, o)]; return d.every((v) => v >= 0) || d.every((v) => v <= 0); };
    g.clearRect(0, 0, n, n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) for (let i = 0; i < 10; i++) if (inside(x + .5, y + .5, pts[i], pts[(i + 1) % 10])) { g.fillStyle = INK[i % 2 ? dark : light]; g.fillRect(x, y, 1, 1); break; }
  }
  window.Pixel = { Art, scenes: { hero: valley(false), close: valley(true), ...cards, room, night, stops, wreath }, star, calm };
})();
