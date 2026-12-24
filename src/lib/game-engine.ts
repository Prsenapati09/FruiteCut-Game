import { sound } from "./audio";
import {
  FRUITS,
  drawFruitFace,
  drawWholeFruit,
  pickFruit,
  type FruitType,
} from "./fruit-art";
import { KNIFE_SHAPES } from "./knife-shapes";
import { KNIVES, type KnifeDef, type KnifeId } from "./knives";

export type GamePhase = "idle" | "playing" | "paused" | "over";

export type RoundStats = {
  score: number;
  sliced: number;
  bestCombo: number;
  duration: number;
};

export type GameCallbacks = {
  onScore: (score: number, combo: number) => void;
  onTime: (remaining: number) => void;
  onEnd: (stats: RoundStats) => void;
};

export const ROUND_DURATION = 60;
export const COMBO_WINDOW = 0.55;

const GRAVITY = 1500;
const TRAIL_LIFE = 175;
const TRAIL_MAX_POINTS = 28;
const TAU = Math.PI * 2;
const HALF_CENTROID = 0.4244;

type WholeFruit = {
  type: FruitType;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  angle: number;
  spin: number;
};

type HalfFruit = {
  type: FruitType;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  rot: number;
  vrot: number;
  side: 1 | -1;
  life: number;
};

type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  life: number;
  maxLife: number;
  gravity: number;
  drag: number;
  kind: "juice" | "spark";
};

type Ring = {
  x: number;
  y: number;
  r0: number;
  r1: number;
  life: number;
  maxLife: number;
  color: string;
  width: number;
};

type FloatText = {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  size: number;
  life: number;
  maxLife: number;
};

type TrailPoint = { x: number; y: number; t: number };

type CachedKnifePaths = {
  blade: Path2D;
  edge: Path2D;
  handle: Path2D;
  guard?: Path2D;
  handleLinePaths: Path2D[];
  ring?: Path2D;
};

const knifePathCache = new Map<KnifeId, CachedKnifePaths>();

function getKnifePaths(id: KnifeId): CachedKnifePaths {
  const cached = knifePathCache.get(id);
  if (cached) return cached;
  const shape = KNIFE_SHAPES[id];
  const built: CachedKnifePaths = {
    blade: new Path2D(shape.blade),
    edge: new Path2D(shape.edge),
    handle: new Path2D(shape.handle),
    guard: shape.guard ? new Path2D(shape.guard) : undefined,
    handleLinePaths: (shape.handleLines ?? []).map((d) => new Path2D(d)),
    ring: shape.ring
      ? new Path2D(
          `M ${shape.ring.x - shape.ring.r} ${shape.ring.y} a ${shape.ring.r} ${shape.ring.r} 0 1 0 ${
            shape.ring.r * 2
          } 0 a ${shape.ring.r} ${shape.ring.r} 0 1 0 ${-shape.ring.r * 2} 0 Z`,
        )
      : undefined,
  };
  knifePathCache.set(id, built);
  return built;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function rand(min: number, max: number) {
  return min + Math.random() * (max - min);
}

function hexToRgba(hex: string, alpha: number) {
  const clean = hex.replace("#", "");
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  const num = Number.parseInt(full, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

const AMBIENT_FRUITS: Array<{
  type: FruitType;
  nx: number;
  ny: number;
  r: number;
  rot: number;
  phase: number;
  bob: number;
}> = [
  { type: "peach", nx: 0.68, ny: 0.14, r: 0.068, rot: 0.3, phase: 0.4, bob: 8 },
  { type: "orange", nx: 0.86, ny: 0.21, r: 0.088, rot: 0.15, phase: 1.6, bob: 10 },
  { type: "kiwi", nx: 0.95, ny: 0.4, r: 0.064, rot: 0.5, phase: 2.7, bob: 7 },
  { type: "lemon", nx: 0.73, ny: 0.43, r: 0.058, rot: -0.5, phase: 3.3, bob: 9 },
  { type: "dragonfruit", nx: 0.61, ny: 0.87, r: 0.1, rot: 0.35, phase: 4.4, bob: 11 },
  { type: "watermelon", nx: 0.84, ny: 0.7, r: 0.188, rot: -0.3, phase: 5.1, bob: 13 },
];

export class FruitGame {
  readonly canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private callbacks: GameCallbacks;
  private knife: KnifeDef = KNIVES.chef;

  private width = 1;
  private height = 1;
  private dpr = 1;

  private state: GamePhase = "idle";
  private raf = 0;
  private lastFrame = 0;
  private destroyed = false;
  private resizeObserver: ResizeObserver | null = null;

  private ambientTime = 0;

  // Round state
  private elapsed = 0;
  private remaining = ROUND_DURATION;
  private score = 0;
  private slicedCount = 0;
  private combo = 0;
  private lastSliceAt = -99;
  private bestCombo = 0;
  private nextSpawnAt = 0.25;
  private pendingSpawns: number[] = [];
  private lastTimerDisplay = -1;
  private lastTickSecond = -1;
  private lastSpawnX = -1;

  // Entities
  private fruits: WholeFruit[] = [];
  private halves: HalfFruit[] = [];
  private particles: Particle[] = [];
  private rings: Ring[] = [];
  private texts: FloatText[] = [];
  private trail: TrailPoint[] = [];

  // Pointer state
  private pointer = {
    x: 0,
    y: 0,
    inside: false,
    down: false,
    pointerId: -1,
    vx: 0,
  };
  private lastPointerMoveAt = 0;

  constructor(canvas: HTMLCanvasElement, callbacks: GameCallbacks) {
    this.canvas = canvas;
    this.callbacks = callbacks;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D context is not available");
    this.ctx = ctx;

    this.canvas.style.touchAction = "none";
    this.resize();
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(this.canvas);

    this.canvas.addEventListener("pointerdown", this.onPointerDown, { passive: true });
    this.canvas.addEventListener("pointermove", this.onPointerMove, { passive: true });
    this.canvas.addEventListener("pointerup", this.onPointerUp, { passive: true });
    this.canvas.addEventListener("pointercancel", this.onPointerUp, { passive: true });
    this.canvas.addEventListener("pointerleave", this.onPointerLeave, { passive: true });
    this.canvas.addEventListener("pointerenter", this.onPointerEnter, { passive: true });

    this.lastFrame = performance.now();
    this.raf = requestAnimationFrame(this.loop);
  }

  /* ---------------------------------------------------------------- */
  /*  Public controls                                                  */
  /* ---------------------------------------------------------------- */

  setKnife(knife: KnifeDef) {
    this.knife = knife;
  }

  startRound() {
    this.clearEntities();
    this.elapsed = 0;
    this.remaining = ROUND_DURATION;
    this.score = 0;
    this.slicedCount = 0;
    this.combo = 0;
    this.lastSliceAt = -99;
    this.bestCombo = 0;
    this.nextSpawnAt = 0.22;
    this.pendingSpawns = [];
    this.lastTimerDisplay = ROUND_DURATION;
    this.lastTickSecond = -1;
    this.lastSpawnX = -1;
    this.trail = [];
    this.pointer.inside = false;
    this.pointer.down = false;
    this.pointer.pointerId = -1;
    this.pointer.vx = 0;
    this.state = "playing";
    this.lastFrame = performance.now();
    this.callbacks.onScore(0, 0);
    this.callbacks.onTime(ROUND_DURATION);
  }

  pause() {
    if (this.state !== "playing") return;
    this.state = "paused";
    this.trail = [];
    this.pointer.inside = false;
    this.pointer.down = false;
    this.pointer.pointerId = -1;
  }

  resume() {
    if (this.state !== "paused") return;
    this.state = "playing";
    this.lastFrame = performance.now();
    this.pointer.down = false;
    this.pointer.pointerId = -1;
    this.pointer.inside = false;
  }

  toIdle() {
    this.state = "idle";
    this.clearEntities();
    this.trail = [];
    this.pointer.inside = false;
    this.pointer.down = false;
    this.pointer.pointerId = -1;
  }

  destroy() {
    this.destroyed = true;
    cancelAnimationFrame(this.raf);
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    this.canvas.removeEventListener("pointerdown", this.onPointerDown);
    this.canvas.removeEventListener("pointermove", this.onPointerMove);
    this.canvas.removeEventListener("pointerup", this.onPointerUp);
    this.canvas.removeEventListener("pointercancel", this.onPointerUp);
    this.canvas.removeEventListener("pointerleave", this.onPointerLeave);
    this.canvas.removeEventListener("pointerenter", this.onPointerEnter);
  }

  private clearEntities() {
    this.fruits = [];
    this.halves = [];
    this.particles = [];
    this.rings = [];
    this.texts = [];
  }

  private resize() {
    const rect = this.canvas.getBoundingClientRect();
    const width = Math.max(1, rect.width);
    const height = Math.max(1, rect.height);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = width;
    this.height = height;
    this.dpr = dpr;
    const pixelWidth = Math.round(width * dpr);
    const pixelHeight = Math.round(height * dpr);
    if (this.canvas.width !== pixelWidth) this.canvas.width = pixelWidth;
    if (this.canvas.height !== pixelHeight) this.canvas.height = pixelHeight;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  /* ---------------------------------------------------------------- */
  /*  Pointer input                                                    */
  /* ---------------------------------------------------------------- */

  private eventPoint(event: PointerEvent) {
    const rect = this.canvas.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  private onPointerEnter = (event: PointerEvent) => {
    if (this.state !== "playing" || event.pointerType === "touch") return;
    const { x, y } = this.eventPoint(event);
    this.pointer.x = x;
    this.pointer.y = y;
    this.pointer.inside = true;
    this.trail = [];
  };

  private onPointerDown = (event: PointerEvent) => {
    if (this.state !== "playing") return;
    if (event.pointerType === "mouse") return;
    const { x, y } = this.eventPoint(event);
    this.pointer.pointerId = event.pointerId;
    this.pointer.down = true;
    this.pointer.inside = true;
    this.pointer.x = x;
    this.pointer.y = y;
    this.pointer.vx = 0;
    this.trail = [{ x, y, t: performance.now() }];
    try {
      this.canvas.setPointerCapture(event.pointerId);
    } catch {
      // Pointer capture is best-effort (some embedded browsers reject it).
    }
  };

  private onPointerMove = (event: PointerEvent) => {
    if (this.state !== "playing") return;
    const isTouch = event.pointerType !== "mouse";
    if (isTouch) {
      if (!this.pointer.down || event.pointerId !== this.pointer.pointerId) return;
    }
    const now = performance.now();
    const { x, y } = this.eventPoint(event);
    const prev = this.trail.length ? this.trail[this.trail.length - 1] : null;
    const prevX = prev && now - prev.t < 90 ? prev.x : this.pointer.x;
    const dt = Math.max(1, now - this.lastPointerMoveAt);

    if (this.lastPointerMoveAt > 0 && this.pointer.inside) {
      const instVx = ((x - prevX) / dt) * 1000;
      this.pointer.vx = lerp(this.pointer.vx, instVx, 0.35);
    }
    this.lastPointerMoveAt = now;
    this.pointer.x = x;
    this.pointer.y = y;
    this.pointer.inside = true;

    if (prev && now - prev.t > 110) {
      // The pointer jumped (or was still for a while): start a fresh stroke.
      this.trail = [{ x, y, t: now }];
      return;
    }

    if (!prev) {
      this.trail.push({ x, y, t: now });
      return;
    }

    const dx = x - prev.x;
    const dy = y - prev.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 1.5) return;

    this.trail.push({ x, y, t: now });
    if (this.trail.length > TRAIL_MAX_POINTS) this.trail.shift();

    if (dist > 1.8) {
      this.trySliceSegment(prev.x, prev.y, x, y);
    }
  };

  private onPointerUp = (event: PointerEvent) => {
    if (event.pointerType === "mouse") return;
    if (event.pointerId !== this.pointer.pointerId) return;
    this.pointer.down = false;
    this.pointer.pointerId = -1;
    this.pointer.inside = false;
    try {
      this.canvas.releasePointerCapture(event.pointerId);
    } catch {
      // Ignore — capture may never have been granted.
    }
  };

  private onPointerLeave = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    this.pointer.inside = false;
    this.pointer.vx = 0;
  };

  /* ---------------------------------------------------------------- */
  /*  Main loop                                                        */
  /* ---------------------------------------------------------------- */

  private loop = (now: number) => {
    if (this.destroyed) return;
    const dt = Math.min(0.05, Math.max(0, (now - this.lastFrame) / 1000));
    this.lastFrame = now;

    if (this.state === "playing") {
      this.updateGame(dt);
    } else if (this.state === "idle" || this.state === "over") {
      this.ambientTime += dt;
    }

    this.pruneTrail(now);
    this.render(now);
    this.raf = requestAnimationFrame(this.loop);
  };

  /* ---------------------------------------------------------------- */
  /*  Gameplay simulation                                              */
  /* ---------------------------------------------------------------- */

  private updateGame(dt: number) {
    this.elapsed += dt;
    this.remaining = Math.max(0, ROUND_DURATION - this.elapsed);

    const display = Math.ceil(this.remaining);
    if (display !== this.lastTimerDisplay) {
      this.lastTimerDisplay = display;
      this.callbacks.onTime(this.remaining);
      if (display <= 5 && display > 0 && display !== this.lastTickSecond) {
        this.lastTickSecond = display;
        sound.playTick(display <= 3);
      }
    }

    // Combo timer runs out.
    if (this.combo > 0 && this.elapsed - this.lastSliceAt > COMBO_WINDOW) {
      this.combo = 0;
      this.callbacks.onScore(this.score, 0);
    }

    if (this.remaining <= 0) {
      this.endRound();
      return;
    }

    // Spawn scheduling
    let guard = 0;
    while (this.nextSpawnAt <= this.elapsed && guard < 8) {
      guard += 1;
      this.queueWave(this.nextSpawnAt);
      const progress = this.nextSpawnAt / ROUND_DURATION;
      this.nextSpawnAt += lerp(0.94, 0.5, progress) * rand(0.84, 1.16);
    }
    while (this.pendingSpawns.length && this.pendingSpawns[0] <= this.elapsed) {
      this.pendingSpawns.shift();
      this.launchFruit();
    }

    // Whole fruits
    for (let i = this.fruits.length - 1; i >= 0; i -= 1) {
      const f = this.fruits[i];
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.vy += GRAVITY * dt;
      f.angle += f.spin * dt;
      if (f.y - f.r > this.height + 36 && f.vy > 0) {
        this.fruits.splice(i, 1);
      } else if (f.x < -f.r * 2.5 || f.x > this.width + f.r * 2.5) {
        if (f.y - f.r > this.height) this.fruits.splice(i, 1);
      }
    }

    // Cut halves
    for (let i = this.halves.length - 1; i >= 0; i -= 1) {
      const h = this.halves[i];
      h.life -= dt;
      h.x += h.vx * dt;
      h.y += h.vy * dt;
      h.vy += GRAVITY * 0.92 * dt;
      h.rot += h.vrot * dt;
      if (h.life <= 0 || (h.y - h.r * 2 > this.height + 40 && h.vy > 0)) {
        this.halves.splice(i, 1);
      }
    }

    // Juice + sparks
    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.vx *= 1 - Math.min(0.5, p.drag * dt);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }

    for (let i = this.rings.length - 1; i >= 0; i -= 1) {
      this.rings[i].life -= dt;
      if (this.rings[i].life <= 0) this.rings.splice(i, 1);
    }

    for (let i = this.texts.length - 1; i >= 0; i -= 1) {
      const txt = this.texts[i];
      txt.life -= dt;
      if (txt.life <= 0) {
        this.texts.splice(i, 1);
        continue;
      }
      txt.y += txt.vy * dt;
      txt.vy *= 1 - Math.min(0.4, 1.8 * dt);
    }
  }

  private queueWave(time: number) {
    const progress = time / ROUND_DURATION;
    let count = 1;
    if (progress > 0.08 && Math.random() < 0.24 + 0.44 * progress) {
      count = 2;
      if (progress > 0.38 && Math.random() < 0.22 + 0.32 * progress) count = 3;
    }
    let offset = 0;
    for (let i = 0; i < count; i += 1) {
      this.pendingSpawns.push(time + offset);
      offset += rand(0.1, 0.19);
    }
    this.pendingSpawns.sort((a, b) => a - b);
  }

  private launchFruit() {
    const W = this.width;
    const H = this.height;
    const baseR = clamp(Math.min(W, H) * 0.066, 29, 48);
    const type = pickFruit();
    const def = FRUITS[type];
    const r = baseR * def.size * rand(0.94, 1.08);

    let x = rand(W * 0.12, W * 0.88);
    if (this.lastSpawnX >= 0 && Math.abs(x - this.lastSpawnX) < W * 0.16 && Math.random() < 0.75) {
      x = clamp(x + (x < W * 0.5 ? W * 0.22 : -W * 0.22), W * 0.1, W * 0.9);
    }
    this.lastSpawnX = x;

    const startY = H + r * 1.15;
    const apexY = H * rand(0.09, 0.36);
    const vy = -Math.sqrt(2 * GRAVITY * (startY - apexY));
    const flightTime = (-2 * vy) / GRAVITY;
    const landingX = clamp(
      x + rand(-0.36, 0.36) * W + (W * 0.5 - x) * 0.26,
      W * 0.07,
      W * 0.93,
    );
    const vx = (landingX - x) / flightTime;

    this.fruits.push({
      type,
      x,
      y: startY,
      vx,
      vy,
      r,
      angle: rand(0, TAU),
      spin: (Math.random() < 0.5 ? -1 : 1) * rand(0.7, 2.4),
    });
  }

  private trySliceSegment(x1: number, y1: number, x2: number, y2: number) {
    if (!this.fruits.length) return;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq < 0.01) return;

    const hits: Array<{ fruit: WholeFruit; t: number }> = [];
    for (const fruit of this.fruits) {
      let t = ((fruit.x - x1) * dx + (fruit.y - y1) * dy) / lenSq;
      t = clamp(t, 0, 1);
      const px = x1 + dx * t;
      const py = y1 + dy * t;
      const hitR = fruit.r * 0.93;
      const distSq = (fruit.x - px) ** 2 + (fruit.y - py) ** 2;
      if (distSq <= hitR * hitR) hits.push({ fruit, t });
    }
    if (!hits.length) return;

    hits.sort((a, b) => a.t - b.t);
    const cutAngle = Math.atan2(dy, dx);
    for (const hit of hits) {
      const idx = this.fruits.indexOf(hit.fruit);
      if (idx === -1) continue;
      this.fruits.splice(idx, 1);
      this.sliceFruit(hit.fruit, cutAngle);
    }
  }

  private sliceFruit(fruit: WholeFruit, cutAngle: number) {
    const def = FRUITS[fruit.type];

    // Combo + score
    if (this.elapsed - this.lastSliceAt <= COMBO_WINDOW) {
      this.combo += 1;
    } else {
      this.combo = 1;
    }
    this.lastSliceAt = this.elapsed;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    this.score += this.combo;
    this.slicedCount += 1;
    this.callbacks.onScore(this.score, this.combo);

    // Halves
    const nx = -Math.sin(cutAngle);
    const ny = Math.cos(cutAngle);
    const tx = Math.cos(cutAngle);
    const ty = Math.sin(cutAngle);
    const c = HALF_CENTROID * fruit.r;
    const sepBase = this.knife.id === "cleaver" ? 1.12 : this.knife.id === "karambit" ? 1.02 : 1;
    const sep = rand(92, 148) * sepBase;

    for (const side of [1, -1] as const) {
      const sideSign = side;
      const along = rand(-34, 34);
      this.halves.push({
        type: fruit.type,
        x: fruit.x + nx * side * c,
        y: fruit.y + ny * side * c,
        vx: fruit.vx * 0.87 + nx * side * sep + tx * along,
        vy: fruit.vy * 0.87 + ny * side * sep + ty * along,
        r: fruit.r,
        rot: cutAngle,
        vrot: sideSign * rand(1.5, 3.4),
        side,
        life: 3,
      });
    }

    // Juice droplets
    const count = Math.round(14 + fruit.r * 0.16);
    for (let i = 0; i < count; i += 1) {
      const angle = rand(0, TAU);
      const speed = rand(70, 430) * (0.72 + fruit.r / 110);
      const side = Math.random() < 0.5 ? 1 : -1;
      const color = def.juice[Math.floor(Math.random() * def.juice.length)];
      this.particles.push({
        x: fruit.x + rand(-0.35, 0.35) * fruit.r,
        y: fruit.y + rand(-0.35, 0.35) * fruit.r,
        vx: fruit.vx * 0.35 + Math.cos(angle) * speed + nx * side * sep * 0.55,
        vy: fruit.vy * 0.35 + Math.sin(angle) * speed + ny * side * sep * 0.55 - 70,
        r: rand(1.7, 4.9) * (0.7 + fruit.r / 95),
        color,
        life: rand(0.42, 0.92),
        maxLife: 1,
        gravity: 1150,
        drag: 1.1,
        kind: "juice",
      });
      const p = this.particles[this.particles.length - 1];
      p.maxLife = p.life;
    }

    // Bright little sparks
    for (let i = 0; i < 5; i += 1) {
      const angle = cutAngle + (i % 2 === 0 ? 0 : Math.PI) + rand(-0.55, 0.55);
      const speed = rand(140, 330);
      this.particles.push({
        x: fruit.x + rand(-0.2, 0.2) * fruit.r,
        y: fruit.y + rand(-0.2, 0.2) * fruit.r,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 40,
        r: rand(1.4, 2.6),
        color: i % 2 === 0 ? "#fff7e2" : this.knife.trail.hot,
        life: rand(0.2, 0.34),
        maxLife: 0.34,
        gravity: 420,
        drag: 2.4,
        kind: "spark",
      });
      const p = this.particles[this.particles.length - 1];
      p.maxLife = p.life;
    }
    if (this.particles.length > 320) {
      this.particles.splice(0, this.particles.length - 320);
    }

    // Juice ring flash
    this.rings.push({
      x: fruit.x,
      y: fruit.y,
      r0: fruit.r * 0.72,
      r1: fruit.r * 1.55,
      life: 0.3,
      maxLife: 0.3,
      color: def.juice[0],
      width: Math.max(2.5, fruit.r * 0.11),
    });

    // Floating score
    this.texts.push({
      x: clamp(fruit.x + rand(-8, 8), 46, this.width - 46),
      y: fruit.y - fruit.r * 0.35,
      vy: -58,
      text: `+${this.combo}`,
      color: this.combo >= 2 ? "#ffe18a" : "#fff8ea",
      size: Math.round(clamp(21 + this.combo * 1.8 + fruit.r * 0.1, 21, 36)),
      life: 0.78,
      maxLife: 0.78,
    });

    // Sound
    sound.playSlice(this.knife, {
      pitch: def.popPitch,
      weight: def.weightFeel,
    });
    if (this.combo >= 2) sound.playCombo(this.combo);
  }

  private endRound() {
    if (this.state !== "playing") return;
    this.state = "over";
    this.combo = 0;
    this.pendingSpawns = [];
    this.trail = [];
    this.pointer.inside = false;
    this.pointer.down = false;
    this.callbacks.onScore(this.score, 0);
    this.callbacks.onTime(0);
    sound.playGameOver();
    const stats: RoundStats = {
      score: this.score,
      sliced: this.slicedCount,
      bestCombo: this.bestCombo,
      duration: ROUND_DURATION,
    };
    this.clearEntities();
    this.callbacks.onEnd(stats);
  }

  private pruneTrail(now: number) {
    while (this.trail.length && now - this.trail[0].t > TRAIL_LIFE) {
      this.trail.shift();
    }
  }

  /* ---------------------------------------------------------------- */
  /*  Rendering                                                        */
  /* ---------------------------------------------------------------- */

  private render(now: number) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    if (this.state === "idle" || this.state === "over") {
      this.drawAmbient();
      return;
    }

    this.drawFruits();
    this.drawParticles();
    this.drawRings();
    this.drawTexts();

    if (this.state === "playing") {
      this.drawTrail(now);
      this.drawKnifeCursor();
    }
  }

  private drawAmbient() {
    const ctx = this.ctx;
    const t = this.ambientTime;
    const base = Math.min(this.width, this.height);
    for (const item of AMBIENT_FRUITS) {
      const x = item.nx * this.width + Math.sin(t * 0.32 + item.phase) * 7;
      const y = item.ny * this.height + Math.sin(t * 0.72 + item.phase) * item.bob;
      const r = base * item.r;
      const rot = item.rot + Math.sin(t * 0.22 + item.phase) * 0.1 + t * 0.018;
      ctx.save();
      ctx.globalAlpha = 0.97;
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.shadowColor = "rgba(0, 0, 0, 0.45)";
      ctx.shadowBlur = Math.min(46, r * 0.42);
      ctx.shadowOffsetY = Math.min(24, r * 0.2);
      drawWholeFruit(ctx, item.type, r);
      ctx.restore();
    }
  }

  private drawFruits() {
    const ctx = this.ctx;
    for (const f of this.fruits) {
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.angle);
      ctx.shadowColor = "rgba(0, 0, 0, 0.36)";
      ctx.shadowBlur = Math.min(28, f.r * 0.62);
      ctx.shadowOffsetY = f.r * 0.24;
      drawWholeFruit(ctx, f.type, f.r);
      ctx.restore();
    }

    for (const h of this.halves) {
      const c = HALF_CENTROID * h.r;
      ctx.save();
      ctx.translate(h.x, h.y);
      ctx.rotate(h.rot);
      ctx.beginPath();
      if (h.side === 1) {
        ctx.rect(-h.r * 1.35, -c, h.r * 2.7, h.r * 2.9);
      } else {
        ctx.rect(-h.r * 1.35, -h.r * 2.9, h.r * 2.7, h.r * 2.9 + c);
      }
      ctx.clip();
      ctx.translate(0, h.side === 1 ? -c : c);
      ctx.shadowColor = "rgba(0, 0, 0, 0.32)";
      ctx.shadowBlur = Math.min(22, h.r * 0.5);
      ctx.shadowOffsetY = h.r * 0.2;
      drawFruitFace(ctx, h.type, h.r);
      ctx.restore();
    }
  }

  private drawParticles() {
    const ctx = this.ctx;
    for (const p of this.particles) {
      const lifeFrac = clamp(p.life / p.maxLife, 0, 1);
      if (p.kind === "spark") {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = lifeFrac;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * (0.5 + lifeFrac * 0.8), 0, TAU);
        ctx.fill();
        ctx.restore();
      } else {
        ctx.save();
        ctx.globalAlpha = Math.pow(lifeFrac, 0.75);
        ctx.fillStyle = p.color;
        const speed = Math.hypot(p.vx, p.vy);
        if (speed > 40) {
          ctx.translate(p.x, p.y);
          ctx.rotate(Math.atan2(p.vy, p.vx));
          ctx.beginPath();
          ctx.ellipse(0, 0, p.r * (1.15 + Math.min(1.3, speed / 520)), p.r, 0, 0, TAU);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, TAU);
          ctx.fill();
        }
        ctx.restore();
      }
    }
  }

  private drawRings() {
    const ctx = this.ctx;
    for (const ring of this.rings) {
      const progress = 1 - clamp(ring.life / ring.maxLife, 0, 1);
      const eased = 1 - (1 - progress) ** 3;
      const radius = lerp(ring.r0, ring.r1, eased);
      const alpha = (1 - progress) ** 1.6 * 0.6;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.strokeStyle = hexToRgba(ring.color, alpha);
      ctx.lineWidth = ring.width * (1 - progress * 0.75);
      ctx.beginPath();
      ctx.arc(ring.x, ring.y, radius, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawTexts() {
    const ctx = this.ctx;
    for (const txt of this.texts) {
      const frac = clamp(txt.life / txt.maxLife, 0, 1);
      const t = 1 - frac;
      const scale = 1 + 0.22 * Math.exp(-t * 11) * Math.cos(t * 16);
      const alpha = Math.min(1, frac * 2.2);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(txt.x, txt.y);
      ctx.scale(scale, scale);
      ctx.font = `800 ${txt.size}px "DM Sans Variable", "DM Sans", system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineWidth = 4;
      ctx.strokeStyle = "rgba(5, 17, 13, 0.55)";
      ctx.shadowColor = "rgba(0, 0, 0, 0.5)";
      ctx.shadowBlur = 8;
      ctx.shadowOffsetY = 2;
      ctx.strokeText(txt.text, 0, 0);
      ctx.fillStyle = txt.color;
      ctx.fillText(txt.text, 0, 0);
      ctx.restore();
    }
  }

  private drawTrail(now: number) {
    const ctx = this.ctx;
    const pts = this.trail;
    if (pts.length < 2) return;
    const trail = this.knife.trail;

    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Outer glow pass
    ctx.globalCompositeOperation = "lighter";
    for (let i = 1; i < pts.length; i += 1) {
      const p0 = pts[i - 1];
      const p1 = pts[i];
      const frac = clamp(1 - (now - p1.t) / TRAIL_LIFE, 0, 1);
      if (frac <= 0) continue;
      ctx.strokeStyle = hexToRgba(trail.glow, 0.08 + 0.2 * frac);
      ctx.lineWidth = trail.width * (3 + 14 * frac);
      ctx.shadowColor = trail.glow;
      ctx.shadowBlur = 22 * frac;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();
    }

    // Coloured mid pass
    ctx.shadowBlur = 0;
    ctx.shadowColor = "transparent";
    for (let i = 1; i < pts.length; i += 1) {
      const p0 = pts[i - 1];
      const p1 = pts[i];
      const frac = clamp(1 - (now - p1.t) / TRAIL_LIFE, 0, 1);
      if (frac <= 0) continue;
      ctx.strokeStyle = hexToRgba(trail.glow, 0.3 + 0.45 * frac);
      ctx.lineWidth = trail.width * (1.5 + 7.2 * frac);
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();
    }

    // Hot core pass
    for (let i = 1; i < pts.length; i += 1) {
      const p0 = pts[i - 1];
      const p1 = pts[i];
      const frac = clamp(1 - (now - p1.t) / TRAIL_LIFE, 0, 1);
      if (frac <= 0) continue;
      ctx.strokeStyle = hexToRgba(trail.core, 0.2 + 0.78 * frac);
      ctx.lineWidth = trail.width * (0.6 + 3.1 * frac);
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawKnifeCursor() {
    if (!this.pointer.inside) return;
    const ctx = this.ctx;
    const shape = KNIFE_SHAPES[this.knife.id];
    const colors = this.knife.canvas;
    const paths = getKnifePaths(this.knife.id);
    const scale = clamp(Math.min(this.width, this.height) / 600, 0.76, 1.08);
    const tilt = 0.54 + clamp(this.pointer.vx * 0.00016, -0.24, 0.24);

    ctx.save();
    ctx.translate(this.pointer.x, this.pointer.y);
    ctx.rotate(tilt);
    ctx.scale(scale, scale);
    ctx.translate(-shape.tip[0], -shape.tip[1]);

    // Soft drop shadow under the whole knife.
    const silhouette = new Path2D();
    silhouette.addPath(paths.blade);
    silhouette.addPath(paths.handle);
    if (paths.guard) silhouette.addPath(paths.guard);
    if (paths.ring) silhouette.addPath(paths.ring);
    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.42)";
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 9;
    ctx.fillStyle = "rgba(3, 11, 8, 0.85)";
    ctx.fill(silhouette);
    ctx.restore();

    // Handle
    const handleGrad = ctx.createLinearGradient(0, 12, 0, 36);
    handleGrad.addColorStop(0, colors.handle);
    handleGrad.addColorStop(1, colors.handleDark);
    ctx.fillStyle = handleGrad;
    ctx.fill(paths.handle);
    ctx.strokeStyle = "rgba(0, 0, 0, 0.35)";
    ctx.lineWidth = 0.9;
    ctx.stroke(paths.handle);

    for (const linePath of paths.handleLinePaths) {
      ctx.strokeStyle = "rgba(255, 255, 255, 0.3)";
      ctx.lineWidth = 1.3;
      ctx.lineCap = "round";
      ctx.stroke(linePath);
    }

    if (paths.ring) {
      ctx.strokeStyle = colors.handle;
      ctx.lineWidth = 3.4;
      ctx.stroke(paths.ring);
      ctx.strokeStyle = "rgba(255, 255, 255, 0.25)";
      ctx.lineWidth = 1;
      ctx.stroke(paths.ring);
    }

    for (const [rx, ry] of shape.rivets ?? []) {
      ctx.beginPath();
      ctx.arc(rx, ry, 1.45, 0, TAU);
      ctx.fillStyle = colors.guard;
      ctx.fill();
      ctx.strokeStyle = "rgba(0, 0, 0, 0.35)";
      ctx.lineWidth = 0.5;
      ctx.stroke();
    }

    // Blade
    const bladeGrad = ctx.createLinearGradient(0, 8, 0, 45);
    bladeGrad.addColorStop(0, "#ffffff");
    bladeGrad.addColorStop(0.48, colors.blade);
    bladeGrad.addColorStop(1, colors.bladeEdge);
    ctx.fillStyle = bladeGrad;
    ctx.fill(paths.blade);
    ctx.strokeStyle = "rgba(20, 32, 30, 0.38)";
    ctx.lineWidth = 0.9;
    ctx.stroke(paths.blade);

    // Spine glint + sharpened edge highlight
    ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
    ctx.lineWidth = 1.5;
    ctx.lineCap = "round";
    ctx.stroke(paths.edge);

    for (const [dx, dy, dr] of shape.dimples ?? []) {
      ctx.beginPath();
      ctx.arc(dx, dy, dr, 0, TAU);
      ctx.fillStyle = "rgba(62, 82, 78, 0.28)";
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
      ctx.lineWidth = 0.55;
      ctx.stroke();
    }

    if (shape.hole) {
      const [hx, hy, hr] = shape.hole;
      ctx.beginPath();
      ctx.arc(hx, hy, hr, 0, TAU);
      ctx.fillStyle = "rgba(6, 19, 15, 0.92)";
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.4)";
      ctx.lineWidth = 0.6;
      ctx.stroke();
    }

    // Guard goes on top of the blade heel.
    if (paths.guard) {
      ctx.fillStyle = colors.guard;
      ctx.fill(paths.guard);
      ctx.strokeStyle = "rgba(0, 0, 0, 0.35)";
      ctx.lineWidth = 0.8;
      ctx.stroke(paths.guard);
    }

    ctx.restore();
  }
}
