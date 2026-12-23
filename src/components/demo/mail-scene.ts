type Vec = readonly [number, number];

interface Geometry {
  /** Step from one letter to the next along a row. */
  step: Vec;
  /** Step from one row to the row behind it. */
  row: Vec;
  /** The bottom edge of a letter. */
  face: Vec;
  height: number;
  /** Space between the two trays, in letters. */
  gap: number;
}

interface Letter {
  /** Place in its row while every letter is in one pile. */
  pile: number;
  /** Place along the row once sorted, counted from the front of the Mail tray. */
  sorted: number;
  skip: boolean;
  /** Last letter in its tray, so its front is in view. */
  front: boolean;
  delay: number;
  height: number;
  shade: number;
  /** Part of the group being pointed out, and how far it has risen, 0 to 1. */
  shown: boolean;
  up: number;
  /** Place along the row in this frame. */
  at: number;
  t: number;
}

const ROWS = 5;
const WIDE: Geometry = { step: [1.06, 0.45], row: [64, -34], face: [58, -31], height: 42, gap: 58 };
const NARROW: Geometry = { step: [0.52, 0.4], row: [46, -27], face: [41, -24], height: 32, gap: 115 };

const SORT_MS = 1200;
const UNSORT_MS = 450;
const SWEEP_MS = 850;
const FILL_MS = 1500;
const CLEAR_MS = 550;
const SHADES = 12;

const shades = (make: (t: number) => string) => Array.from({ length: SHADES }, (_, i) => make(i / (SHADES - 1)));
const MAIL = shades((t) => `hsl(210 ${6 + t * 6}% ${98 - t * 13}%)`);
const SKIP = shades((t) => `hsl(213 ${80 - t * 10}% ${73 - t * 14}%)`);

/** Repeatable scatter, so each letter keeps its own shade and height. */
const scatter = (i: number, salt: number) => {
  const v = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const easeInOut = (x: number) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);

/**
 * Letters filed in two trays. A run tips them back into one pile, a wave
 * passes through while the pipeline works, then the ones to skip slide out.
 */
export class MailScene {
  private rows: Letter[][] = [];
  private mailLength = 0;
  private skipLength = 0;
  private skip = 0;
  private pending: number | null = null;

  /** 0 is one pile, 1 is sorted. */
  private sort = 1;
  private sortTarget = 1;
  private sweeping = false;
  private sweep = 0;
  private sweepStrength = 0;
  private pointer: { row: number; at: number } | null = null;
  private hover = { row: 0, at: 0, strength: 0 };

  /** 0 is an empty floor, 1 has every letter in place. */
  private fill = 1;
  private fillTarget = 1;
  private delivery: { total: number; skip: number | null } | null = null;

  private frame = 0;
  private last = 0;

  constructor(
    private canvas: HTMLCanvasElement,
    private total: number,
    skip: number | null,
    private still: boolean,
  ) {
    this.deal(skip ?? 0);
    if (skip === null) this.sort = this.sortTarget = 0;
  }

  /** Choose which letters leave each row, spread evenly but not regularly. */
  private deal(skip: number) {
    this.skip = skip;
    const perRow = Math.ceil(this.total / ROWS);
    this.rows = [];
    this.mailLength = 0;
    this.skipLength = 0;
    const counts = Array.from({ length: ROWS }, (_, r) => Math.floor(skip / ROWS) + (r < skip % ROWS ? 1 : 0));
    const longestMail = perRow - Math.min(...counts);

    for (let r = 0; r < ROWS; r++) {
      const size = Math.min(perRow, this.total - r * perRow);
      const order = Array.from({ length: size }, (_, i) => i).sort((a, b) => scatter(r * 1000 + a, 7) - scatter(r * 1000 + b, 7));
      const chosen = new Set(order.slice(0, counts[r]));
      let mail = 0;
      let out = 0;
      const row: Letter[] = [];
      for (let i = 0; i < size; i++) {
        const key = r * 1000 + i;
        const leaves = chosen.has(i);
        row.push({
          pile: i,
          sorted: leaves ? longestMail + out++ : mail++,
          skip: leaves,
          front: false,
          delay: leaves ? scatter(key, 3) * 0.4 : 0.15,
          height: 0.9 + 0.1 * scatter(key, 1) + (scatter(key, 5) > 0.985 ? 0.14 : 0),
          shade: Math.floor(scatter(key, 2) * SHADES),
          shown: false,
          up: 0,
          at: 0,
          t: 1,
        });
      }
      for (const kind of [true, false]) {
        const last = row.findLast((l) => l.skip === kind);
        if (last) last.front = true;
      }
      this.rows.push(row);
      this.mailLength = longestMail;
      this.skipLength = Math.max(this.skipLength, out);
    }
  }

  /** Tip everything back into one pile and start looking through it. */
  start() {
    if (this.still) return;
    this.sortTarget = 0;
    this.sweeping = true;
    this.wake();
  }

  /** Slide the chosen letters out. Pass replay to run it from the pile again. */
  finish(skip: number, replay = false) {
    this.sweeping = false;
    if (this.delivery) {
      this.delivery.skip = skip;
      return;
    }
    if (this.still) {
      this.deal(skip);
      this.sort = this.sortTarget = 1;
      this.draw();
      return;
    }
    if (replay) this.sort = 0;
    this.pending = skip;
    this.sortTarget = 0;
    this.wake();
  }

  /** Clear the floor, then post a different pile of letters onto it. A null skip leaves them unsorted. */
  replace(total: number, skip: number | null) {
    this.sweeping = false;
    this.pending = null;
    if (this.still) {
      this.total = total;
      this.deal(skip ?? 0);
      this.sort = this.sortTarget = skip === null ? 0 : 1;
      this.draw();
      return;
    }
    this.delivery = { total, skip };
    this.fillTarget = 0;
    this.wake();
  }

  /** Raise one group. Its letters are the first or last of the sorted tray, or a block from the other tray. */
  show(group: { fromSkip: number; fromMail: number; end: boolean } | null) {
    const pick = (skip: boolean, count: number, end: boolean) => {
      const letters = this.rows.flat().filter((l) => l.skip === skip).sort((a, b) => a.sorted - b.sorted);
      return new Set(count <= 0 ? [] : end ? letters.slice(-count) : letters.slice(0, count));
    };
    const skip = group && pick(true, group.fromSkip, group.end);
    const mail = group && pick(false, group.fromMail, true);
    for (const l of this.rows.flat()) {
      l.shown = Boolean(skip?.has(l) || mail?.has(l));
      if (this.still) l.up = l.shown ? 1 : 0;
    }
    if (this.still) this.draw();
    else this.wake();
  }

  point(x: number, y: number) {
    if (this.still) return;
    const { g, scale, originX, originY } = this.view();
    const px = x / scale - originX - g.face[0] / 2;
    const py = y / scale - originY - g.face[1] / 2 + g.height * 0.8;
    const det = g.step[0] * g.row[1] - g.step[1] * g.row[0];
    const at = (px * g.row[1] - py * g.row[0]) / det;
    const row = (py * g.step[0] - px * g.step[1]) / det;
    this.pointer = row > -0.8 && row < ROWS - 0.2 && at > -30 && at < this.total / ROWS + g.gap + 30 ? { row, at } : null;
    this.wake();
  }

  leave() {
    this.pointer = null;
    this.wake();
  }

  destroy() {
    cancelAnimationFrame(this.frame);
  }

  private wake() {
    if (this.frame) return;
    this.last = performance.now();
    this.frame = requestAnimationFrame(this.tick);
  }

  private tick = (now: number) => {
    const dt = Math.min(now - this.last, 50);
    this.last = now;
    this.frame = 0;

    if (this.fill > this.fillTarget) this.fill = Math.max(0, this.fill - dt / CLEAR_MS);
    else if (this.fill < this.fillTarget) this.fill = Math.min(1, this.fill + dt / FILL_MS);
    if (this.fill === 0 && this.delivery) {
      this.total = this.delivery.total;
      this.deal(this.delivery.skip ?? 0);
      this.sort = 0;
      this.sortTarget = this.delivery.skip === null ? 0 : 1;
      this.fillTarget = this.total > 0 ? 1 : 0;
      this.delivery = null;
    }

    // Letters only sort themselves once they have all landed.
    if (this.fill === 1) {
      if (this.sort > this.sortTarget) this.sort = Math.max(0, this.sort - dt / UNSORT_MS);
      else if (this.sort < this.sortTarget) this.sort = Math.min(1, this.sort + dt / SORT_MS);
    }
    if (this.sort === 0 && this.pending !== null) {
      this.deal(this.pending);
      this.pending = null;
      this.sortTarget = 1;
    }

    let rising = false;
    for (const row of this.rows)
      for (const l of row) {
        const to = l.shown ? 1 : 0;
        if (l.up === to) continue;
        l.up += (to - l.up) * (1 - Math.exp(-dt / 90));
        if (Math.abs(to - l.up) < 0.01) l.up = to;
        rising = true;
      }

    this.sweep = (this.sweep + dt / SWEEP_MS) % 1;
    this.sweepStrength += ((this.sweeping ? 1 : 0) - this.sweepStrength) * (1 - Math.exp(-dt / 90));
    if (this.sweepStrength < 0.01 && !this.sweeping) this.sweepStrength = 0;

    const h = this.hover;
    if (this.pointer) {
      const follow = h.strength < 0.02 ? 1 : 1 - Math.exp(-dt / 70);
      h.row += (this.pointer.row - h.row) * follow;
      h.at += (this.pointer.at - h.at) * follow;
    }
    h.strength += ((this.pointer ? 1 : 0) - h.strength) * (1 - Math.exp(-dt / 110));
    if (h.strength < 0.01 && !this.pointer) h.strength = 0;

    this.draw();

    const hoverMoving = this.pointer
      ? h.strength < 0.99 || Math.abs(this.pointer.at - h.at) > 0.5 || Math.abs(this.pointer.row - h.row) > 0.01
      : h.strength > 0;
    if (rising || this.fill !== this.fillTarget || this.delivery || this.sort !== this.sortTarget || this.pending !== null || this.sweepStrength > 0 || hoverMoving) {
      this.frame = requestAnimationFrame(this.tick);
    }
  };

  /** An empty floor keeps the size of a full one. */
  private pileLength() {
    return Math.ceil((this.total || 3000) / ROWS);
  }

  /** Fits both trays to the canvas. The total length never changes, so the scale does not either. */
  private view() {
    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;
    const g = width < 560 ? NARROW : WIDE;
    const length = this.pileLength() + g.gap;
    const right = g.step[0] * length + g.row[0] * ROWS + 22;
    const top = g.row[1] * ROWS - g.height - 16;
    const bottom = g.step[1] * length + 14;
    const scale = Math.min(width / right, height / (bottom - top));
    return {
      g,
      scale,
      width,
      height,
      originX: (width / scale - right) / 2 + 11,
      originY: (height / scale - (bottom - top)) / 2 - top,
    };
  }

  private tray(ctx: CanvasRenderingContext2D, g: Geometry, from: number, length: number) {
    const x = g.step[0] * from;
    const y = g.step[1] * from;
    const ex = x + g.step[0] * length;
    const ey = y + g.step[1] * length;
    ctx.beginPath();
    ctx.moveTo(x - 10, y + 4);
    ctx.lineTo(ex, ey + 10);
    ctx.lineTo(ex + g.row[0] * ROWS + 8, ey + g.row[1] * ROWS + 6);
    ctx.lineTo(x + g.row[0] * ROWS, y + g.row[1] * ROWS);
    ctx.fill();
  }

  draw() {
    const { g, scale, width, height, originX, originY } = this.view();
    if (!width) return;
    const dpr = Math.min(window.devicePixelRatio || 1, this.sort === 1 ? 3 : 2);
    const w = Math.round(width * dpr);
    const h = Math.round(height * dpr);
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    const ctx = this.canvas.getContext("2d")!;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, originX * dpr * scale, originY * dpr * scale);

    const pileLength = this.pileLength();
    const s = easeInOut(this.sort);
    ctx.fillStyle = "#2b333b";
    this.tray(ctx, g, 0, pileLength + ((this.total ? this.mailLength : pileLength) - pileLength) * s);
    if (this.skip > 0 && s > 0) {
      ctx.globalAlpha = s;
      this.tray(ctx, g, this.mailLength + g.gap, this.skipLength);
      ctx.globalAlpha = 1;
    }

    const wave = this.sweep * (pileLength + 160) - 80;
    const [sx, sy] = g.step;
    const [fx, fy] = g.face;
    ctx.lineJoin = "round";

    for (let r = ROWS - 1; r >= 0; r--) {
      const row = this.rows[r];
      for (const l of row) {
        l.t = easeInOut(clamp((this.sort - l.delay) / (1 - 0.4)));
        if (this.sort === 1) l.t = 1;
        l.at = l.pile + (l.sorted + (l.skip ? g.gap : 0) - l.pile) * l.t;
      }
      const ordered = this.sort > 0 && this.sort < 1 ? row.toSorted((a, b) => a.at - b.at) : this.sort === 1 ? sortedOrder(row) : row;
      const hoverRow = Math.exp(-(((r - this.hover.row) / 0.75) ** 2)) * this.hover.strength;

      for (let i = 0; i < ordered.length; i++) {
        const l = ordered[i];
        // Letters land from the front of the tray to the back.
        const landed = this.fill === 1 ? 1 : clamp((this.fill - (i / ordered.length) * 0.7 - r * 0.02) / 0.22);
        if (landed === 0) continue;
        let lift = (1 - landed) ** 2 * g.height * 5 + l.up * g.height * 0.6;
        if (l.skip && l.t > 0 && l.t < 1) lift += Math.sin(Math.PI * l.t) * g.height * 1.5;
        if (this.sweepStrength > 0) lift += Math.exp(-(((l.at - wave + r * 14) / 17) ** 2)) * g.height * 0.55 * this.sweepStrength;
        if (hoverRow > 0.02) lift += Math.exp(-(((l.at - this.hover.at) / 15) ** 2)) * g.height * 0.7 * hoverRow;

        const blue = l.skip && this.sort > l.delay * 0.6 && this.sort > 0;
        const tall = g.height * l.height;
        const x = sx * l.at + g.row[0] * r;
        const y = sy * l.at + g.row[1] * r - lift;
        if (landed < 1) ctx.globalAlpha = landed;
        ctx.fillStyle = (blue ? SKIP : MAIL)[l.shade];
        ctx.strokeStyle = blue ? "#1d4f91" : "#8d97a1";
        ctx.lineWidth = 0.45;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + fx, y + fy);
        ctx.lineTo(x + fx, y + fy - tall);
        ctx.lineTo(x, y - tall);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        if (lift > 6 || i === ordered.length - 1 || (l.front && this.sort > 0.9)) {
          ctx.strokeStyle = blue ? "#143a6c" : "#5b6670";
          ctx.lineWidth = lift > 6 ? 0.7 : 1.1;
          ctx.beginPath();
          ctx.moveTo(x, y - tall);
          ctx.lineTo(x + fx / 2, y + fy / 2 - tall * 0.45);
          ctx.lineTo(x + fx, y + fy - tall);
          ctx.stroke();
        }
        if (landed < 1) ctx.globalAlpha = 1;
      }
    }
  }
}

/** Mail first, then skip. Each keeps its own order, so no sort is needed. */
function sortedOrder(row: Letter[]) {
  return [...row.filter((l) => !l.skip), ...row.filter((l) => l.skip)];
}
