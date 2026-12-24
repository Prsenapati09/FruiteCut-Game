export const FRUIT_TYPES = [
  "watermelon",
  "orange",
  "kiwi",
  "dragonfruit",
  "lemon",
  "peach",
] as const;

export type FruitType = (typeof FRUIT_TYPES)[number];

export type FruitDef = {
  type: FruitType;
  label: string;
  size: number;
  weight: number;
  juice: string[];
  popPitch: number;
  weightFeel: number;
};

export const FRUITS: Record<FruitType, FruitDef> = {
  watermelon: {
    type: "watermelon",
    label: "Watermelon",
    size: 1.14,
    weight: 0.2,
    juice: ["#ff4d6d", "#ff8fa3", "#ffd0d8", "#3fae5a"],
    popPitch: 0.82,
    weightFeel: 1.2,
  },
  orange: {
    type: "orange",
    label: "Orange",
    size: 0.94,
    weight: 0.2,
    juice: ["#ffb02e", "#ffd166", "#ff8c1a", "#fff0c2"],
    popPitch: 1.08,
    weightFeel: 0.95,
  },
  kiwi: {
    type: "kiwi",
    label: "Kiwi",
    size: 0.88,
    weight: 0.15,
    juice: ["#9bd94f", "#c8ee73", "#5fae3c", "#f6f7d4"],
    popPitch: 1.14,
    weightFeel: 0.9,
  },
  dragonfruit: {
    type: "dragonfruit",
    label: "Dragon fruit",
    size: 1.02,
    weight: 0.15,
    juice: ["#ff4f95", "#ff8fbb", "#ffe3ef", "#2c2a35"],
    popPitch: 1.02,
    weightFeel: 1,
  },
  lemon: {
    type: "lemon",
    label: "Lemon",
    size: 0.9,
    weight: 0.15,
    juice: ["#ffe14a", "#fff29a", "#f4c21c", "#fffbe0"],
    popPitch: 1.22,
    weightFeel: 0.85,
  },
  peach: {
    type: "peach",
    label: "Peach",
    size: 0.94,
    weight: 0.15,
    juice: ["#ff9b7a", "#ffc2a3", "#ff6f7d", "#ffe6c7"],
    popPitch: 1,
    weightFeel: 0.95,
  },
};

export const FRUIT_LIST: FruitDef[] = FRUIT_TYPES.map((type) => FRUITS[type]);

const TAU = Math.PI * 2;

export function pickFruit(): FruitType {
  let roll = Math.random();
  for (const def of FRUIT_LIST) {
    roll -= def.weight;
    if (roll <= 0) return def.type;
  }
  return FRUIT_TYPES[0];
}

/** Small deterministic generator so surface details never flicker. */
function seeded(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function circlePath(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.closePath();
}

function radialFill(
  ctx: CanvasRenderingContext2D,
  r: number,
  stops: Array<[number, string]>,
  fx = -0.36,
  fy = -0.42,
) {
  const gradient = ctx.createRadialGradient(fx * r, fy * r, r * 0.06, 0, 0, r * 1.08);
  for (const [offset, color] of stops) gradient.addColorStop(offset, color);
  return gradient;
}

function linearFill(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  stops: Array<[number, string]>,
) {
  const gradient = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [offset, color] of stops) gradient.addColorStop(offset, color);
  return gradient;
}

function gloss(
  ctx: CanvasRenderingContext2D,
  r: number,
  alpha = 0.26,
  rx = 0.3,
  ry = 0.16,
) {
  ctx.save();
  ctx.translate(-r * 0.34, -r * 0.42);
  ctx.rotate(-0.58);
  ctx.beginPath();
  ctx.ellipse(0, 0, r * rx, r * ry, 0, 0, TAU);
  ctx.fillStyle = `rgba(255,255,255,${alpha})`;
  ctx.fill();
  ctx.restore();
}

function leaf(
  ctx: CanvasRenderingContext2D,
  r: number,
  x: number,
  y: number,
  angle: number,
  length = 0.52,
  width = 0.22,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const l = r * length;
  const w = r * width;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(l * 0.5, -w, l, 0);
  ctx.quadraticCurveTo(l * 0.5, w * 0.82, 0, 0);
  ctx.closePath();
  ctx.fillStyle = linearFill(ctx, 0, 0, l, 0, [
    [0, "#79d96b"],
    [0.55, "#3da85a"],
    [1, "#1a7345"],
  ]);
  ctx.fill();
  ctx.strokeStyle = "rgba(8, 66, 40, 0.4)";
  ctx.lineWidth = Math.max(0.8, r * 0.022);
  ctx.beginPath();
  ctx.moveTo(l * 0.08, 0);
  ctx.quadraticCurveTo(l * 0.5, -w * 0.08, l * 0.9, 0);
  ctx.stroke();
  ctx.restore();
}

function drawWatermelonWhole(ctx: CanvasRenderingContext2D, r: number) {
  const radius = r * 0.96;
  circlePath(ctx, 0, 0, radius);
  ctx.fillStyle = radialFill(ctx, radius, [
    [0, "#7bdc82"],
    [0.38, "#33a95b"],
    [0.78, "#157347"],
    [1, "#0a4a2c"],
  ]);
  ctx.fill();

  ctx.save();
  circlePath(ctx, 0, 0, radius);
  ctx.clip();
  const bands = [-0.86, -0.46, 0, 0.46, 0.86];
  for (const band of bands) {
    ctx.beginPath();
    ctx.moveTo(radius * band * 0.72, -radius * 1.04);
    ctx.bezierCurveTo(
      radius * (band * 1.28 + 0.06),
      -radius * 0.36,
      radius * (band * 1.28 - 0.06),
      radius * 0.36,
      radius * band * 0.72,
      radius * 1.04,
    );
    ctx.strokeStyle = "rgba(4, 58, 32, 0.68)";
    ctx.lineWidth = radius * (0.12 + Math.abs(band) * 0.035);
    ctx.lineCap = "round";
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(radius * (band * 0.72 + 0.08), -radius * 1.04);
    ctx.bezierCurveTo(
      radius * (band * 1.28 + 0.16),
      -radius * 0.36,
      radius * (band * 1.28 + 0.04),
      radius * 0.36,
      radius * (band * 0.72 + 0.08),
      radius * 1.04,
    );
    ctx.strokeStyle = "rgba(156, 238, 148, 0.15)";
    ctx.lineWidth = radius * 0.035;
    ctx.stroke();
  }
  ctx.restore();

  circlePath(ctx, 0, 0, radius);
  ctx.strokeStyle = "rgba(4, 54, 30, 0.5)";
  ctx.lineWidth = radius * 0.045;
  ctx.stroke();

  gloss(ctx, radius, 0.24, 0.3, 0.17);

  ctx.strokeStyle = "#6f4d2c";
  ctx.lineWidth = Math.max(1.5, r * 0.075);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(r * 0.03, -radius * 0.95);
  ctx.quadraticCurveTo(r * 0.08, -radius * 1.06, r * 0.18, -radius * 1.1);
  ctx.stroke();
}

function drawOrangeWhole(ctx: CanvasRenderingContext2D, r: number) {
  const radius = r * 0.92;
  circlePath(ctx, 0, 0, radius);
  ctx.fillStyle = radialFill(ctx, radius, [
    [0, "#ffe07b"],
    [0.35, "#ffb52e"],
    [0.75, "#f18a0c"],
    [1, "#c96500"],
  ]);
  ctx.fill();

  ctx.save();
  circlePath(ctx, 0, 0, radius);
  ctx.clip();
  const rand = seeded(17);
  for (let i = 0; i < 34; i += 1) {
    const angle = rand() * TAU;
    const dist = Math.sqrt(rand()) * radius * 0.86;
    const px = Math.cos(angle) * dist;
    const py = Math.sin(angle) * dist;
    ctx.beginPath();
    ctx.arc(px, py, radius * (0.018 + rand() * 0.026), 0, TAU);
    ctx.fillStyle =
      i % 3 === 0 ? "rgba(255, 238, 180, 0.32)" : "rgba(173, 82, 0, 0.2)";
    ctx.fill();
  }
  gloss(ctx, radius, 0.34, 0.28, 0.15);
  ctx.restore();

  circlePath(ctx, 0, 0, radius);
  ctx.strokeStyle = "rgba(156, 72, 0, 0.35)";
  ctx.lineWidth = radius * 0.045;
  ctx.stroke();

  // Stem + leaf
  ctx.strokeStyle = "#6d4a26";
  ctx.lineWidth = Math.max(1.5, r * 0.065);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(0, -radius * 0.92);
  ctx.lineTo(r * 0.04, -radius * 1.06);
  ctx.stroke();
  leaf(ctx, radius, r * 0.07, -radius * 1.01, -0.45, 0.58, 0.24);
}

function drawKiwiWhole(ctx: CanvasRenderingContext2D, r: number) {
  const radius = r * 0.89;
  circlePath(ctx, 0, 0, radius);
  ctx.fillStyle = radialFill(ctx, radius, [
    [0, "#d9ad72"],
    [0.4, "#ad7c46"],
    [0.8, "#7f5227"],
    [1, "#543217"],
  ]);
  ctx.fill();

  ctx.save();
  circlePath(ctx, 0, 0, radius);
  ctx.clip();
  const rand = seeded(31);
  ctx.lineCap = "round";
  for (let i = 0; i < 70; i += 1) {
    const angle = rand() * TAU;
    const dist = Math.sqrt(rand()) * radius * 0.94;
    const px = Math.cos(angle) * dist;
    const py = Math.sin(angle) * dist;
    const len = radius * (0.04 + rand() * 0.05);
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px + Math.cos(angle + 1.2) * len, py + Math.sin(angle + 1.2) * len);
    ctx.strokeStyle =
      i % 2 === 0 ? "rgba(236, 202, 150, 0.3)" : "rgba(68, 39, 14, 0.28)";
    ctx.lineWidth = Math.max(0.7, r * 0.018);
    ctx.stroke();
  }
  gloss(ctx, radius, 0.2, 0.28, 0.16);
  ctx.restore();

  circlePath(ctx, 0, 0, radius);
  ctx.strokeStyle = "rgba(56, 32, 12, 0.4)";
  ctx.lineWidth = radius * 0.04;
  ctx.stroke();
}

function drawDragonfruitWhole(ctx: CanvasRenderingContext2D, r: number) {
  const radius = r * 0.87;

  // Leafy scales fanned out behind the body.
  for (let i = 0; i < 9; i += 1) {
    const angle = (i / 9) * TAU + 0.22;
    ctx.save();
    ctx.rotate(angle);
    const base = radius * 0.62;
    const tip = r * (i % 2 === 0 ? 1.14 : 1.04);
    const half = r * (i % 2 === 0 ? 0.25 : 0.21);
    ctx.beginPath();
    ctx.moveTo(base, 0);
    ctx.quadraticCurveTo((base + tip) * 0.52, -half, tip, 0);
    ctx.quadraticCurveTo((base + tip) * 0.52, half, base, 0);
    ctx.closePath();
    ctx.fillStyle = linearFill(ctx, base, 0, tip, 0, [
      [0, "#c9185a"],
      [0.45, "#ff6aa0"],
      [0.76, "#b9e36b"],
      [1, "#3c9c4d"],
    ]);
    ctx.fill();
    ctx.restore();
  }

  circlePath(ctx, 0, 0, radius);
  ctx.fillStyle = radialFill(ctx, radius, [
    [0, "#ff86b5"],
    [0.36, "#f33d7d"],
    [0.78, "#ca1b5c"],
    [1, "#8f0d43"],
  ]);
  ctx.fill();

  ctx.save();
  circlePath(ctx, 0, 0, radius);
  ctx.clip();
  gloss(ctx, radius, 0.3, 0.3, 0.16);
  const rand = seeded(52);
  for (let i = 0; i < 14; i += 1) {
    const angle = rand() * TAU;
    const dist = Math.sqrt(rand()) * radius * 0.82;
    ctx.beginPath();
    ctx.arc(
      Math.cos(angle) * dist,
      Math.sin(angle) * dist,
      radius * (0.012 + rand() * 0.014),
      0,
      TAU,
    );
    ctx.fillStyle = "rgba(255, 210, 228, 0.28)";
    ctx.fill();
  }
  ctx.restore();

  circlePath(ctx, 0, 0, radius);
  ctx.strokeStyle = "rgba(108, 8, 50, 0.42)";
  ctx.lineWidth = radius * 0.045;
  ctx.stroke();
}

function drawLemonWhole(ctx: CanvasRenderingContext2D, r: number) {
  // Pointed nubs
  circlePath(ctx, -r * 0.96, 0, r * 0.11);
  ctx.fillStyle = "#e3aa06";
  ctx.fill();
  circlePath(ctx, r * 0.96, 0, r * 0.11);
  ctx.fillStyle = "#eab208";
  ctx.fill();

  ctx.save();
  ctx.scale(1, 0.8);
  const radius = r * 0.97;
  circlePath(ctx, 0, 0, radius);
  ctx.fillStyle = radialFill(ctx, radius, [
    [0, "#fff690"],
    [0.36, "#ffe23f"],
    [0.76, "#f6c414"],
    [1, "#d39600"],
  ]);
  ctx.fill();

  circlePath(ctx, 0, 0, radius);
  ctx.clip();
  const rand = seeded(73);
  for (let i = 0; i < 38; i += 1) {
    const angle = rand() * TAU;
    const dist = Math.sqrt(rand()) * radius * 0.9;
    ctx.beginPath();
    ctx.arc(
      Math.cos(angle) * dist,
      Math.sin(angle) * dist,
      radius * (0.012 + rand() * 0.018),
      0,
      TAU,
    );
    ctx.fillStyle =
      i % 3 === 0 ? "rgba(255, 252, 205, 0.4)" : "rgba(190, 137, 0, 0.18)";
    ctx.fill();
  }
  gloss(ctx, radius, 0.36, 0.3, 0.14);
  ctx.restore();

  ctx.save();
  ctx.scale(1, 0.8);
  circlePath(ctx, 0, 0, r * 0.97);
  ctx.strokeStyle = "rgba(170, 118, 0, 0.36)";
  ctx.lineWidth = r * 0.04;
  ctx.stroke();
  ctx.restore();
}

function drawPeachWhole(ctx: CanvasRenderingContext2D, r: number) {
  const radius = r * 0.93;
  circlePath(ctx, 0, 0, radius);
  ctx.fillStyle = radialFill(ctx, radius, [
    [0, "#ffe0b8"],
    [0.3, "#ffb18f"],
    [0.64, "#ff7f7c"],
    [1, "#e24a68"],
  ]);
  ctx.fill();

  ctx.save();
  circlePath(ctx, 0, 0, radius);
  ctx.clip();
  // Warm blush at the lower right
  const blush = ctx.createRadialGradient(
    radius * 0.42,
    radius * 0.5,
    radius * 0.04,
    radius * 0.42,
    radius * 0.5,
    radius * 0.8,
  );
  blush.addColorStop(0, "rgba(228, 48, 92, 0.5)");
  blush.addColorStop(1, "rgba(228, 48, 92, 0)");
  ctx.fillStyle = blush;
  ctx.fillRect(-radius, -radius, radius * 2, radius * 2);

  ctx.beginPath();
  ctx.moveTo(-r * 0.02, -radius * 1.02);
  ctx.bezierCurveTo(r * 0.26, -r * 0.35, r * 0.3, r * 0.45, r * 0.06, radius * 1.02);
  ctx.strokeStyle = "rgba(170, 46, 74, 0.4)";
  ctx.lineWidth = r * 0.07;
  ctx.lineCap = "round";
  ctx.stroke();

  gloss(ctx, radius, 0.3, 0.26, 0.16);
  ctx.restore();

  circlePath(ctx, 0, 0, radius);
  ctx.strokeStyle = "rgba(165, 42, 66, 0.32)";
  ctx.lineWidth = radius * 0.04;
  ctx.stroke();

  ctx.strokeStyle = "#6a4425";
  ctx.lineWidth = Math.max(1.5, r * 0.06);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(0, -radius * 0.9);
  ctx.lineTo(-r * 0.03, -radius * 1.08);
  ctx.stroke();
  leaf(ctx, radius, -r * 0.02, -radius * 1.03, -2.55, 0.55, 0.22);
  leaf(ctx, radius, -r * 0.02, -radius * 1.03, -3.62, 0.62, 0.24);
}

/** Draws a whole fruit centred on the current canvas origin. */
export function drawWholeFruit(
  ctx: CanvasRenderingContext2D,
  type: FruitType,
  r: number,
) {
  ctx.save();
  switch (type) {
    case "watermelon":
      drawWatermelonWhole(ctx, r);
      break;
    case "orange":
      drawOrangeWhole(ctx, r);
      break;
    case "kiwi":
      drawKiwiWhole(ctx, r);
      break;
    case "dragonfruit":
      drawDragonfruitWhole(ctx, r);
      break;
    case "lemon":
      drawLemonWhole(ctx, r);
      break;
    case "peach":
      drawPeachWhole(ctx, r);
      break;
  }
  ctx.restore();
}

/* ------------------------------------------------------------------ */
/*  Cross-sections used for the two cut halves                         */
/* ------------------------------------------------------------------ */

function scatterSeeds(
  ctx: CanvasRenderingContext2D,
  count: number,
  seed: number,
  minR: number,
  maxR: number,
  size: number,
  color: string,
) {
  const rand = seeded(seed);
  ctx.fillStyle = color;
  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * TAU + rand() * 0.5;
    const dist = minR + rand() * (maxR - minR);
    const px = Math.cos(angle) * dist;
    const py = Math.sin(angle) * dist;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(angle + Math.PI / 2);
    ctx.beginPath();
    ctx.ellipse(0, 0, size * (0.55 + rand() * 0.25), size * (1 + rand() * 0.35), 0, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
}

function drawWatermelonFace(ctx: CanvasRenderingContext2D, r: number) {
  circlePath(ctx, 0, 0, r);
  ctx.fillStyle = linearFill(ctx, -r, -r, r, r, [
    [0, "#2f8f4f"],
    [0.5, "#1c6f3e"],
    [1, "#124f2d"],
  ]);
  ctx.fill();
  circlePath(ctx, 0, 0, r * 0.89);
  ctx.fillStyle = "#a8d18a";
  ctx.fill();
  circlePath(ctx, 0, 0, r * 0.86);
  ctx.fillStyle = "#f7f2dc";
  ctx.fill();
  circlePath(ctx, 0, 0, r * 0.81);
  ctx.fillStyle = radialFill(
    ctx,
    r * 0.81,
    [
      [0, "#ff8a9b"],
      [0.55, "#ff5d78"],
      [1, "#f03057"],
    ],
    -0.1,
    -0.12,
  );
  ctx.fill();

  ctx.save();
  circlePath(ctx, 0, 0, r * 0.81);
  ctx.clip();
  scatterSeeds(ctx, 9, 11, r * 0.34, r * 0.64, r * 0.055, "#2a1519");
  scatterSeeds(ctx, 5, 29, r * 0.16, r * 0.26, r * 0.04, "#3a1c22");
  ctx.restore();

  circlePath(ctx, 0, 0, r * 0.81);
  ctx.strokeStyle = "rgba(255, 214, 220, 0.5)";
  ctx.lineWidth = r * 0.022;
  ctx.stroke();
}

function drawOrangeFace(ctx: CanvasRenderingContext2D, r: number) {
  circlePath(ctx, 0, 0, r);
  ctx.fillStyle = "#f29012";
  ctx.fill();
  circlePath(ctx, 0, 0, r * 0.92);
  ctx.fillStyle = "#ffe3b0";
  ctx.fill();
  circlePath(ctx, 0, 0, r * 0.84);
  ctx.fillStyle = radialFill(
    ctx,
    r * 0.84,
    [
      [0, "#ffd477"],
      [0.55, "#ffb53f"],
      [1, "#ff961f"],
    ],
    0,
    0,
  );
  ctx.fill();

  ctx.save();
  circlePath(ctx, 0, 0, r * 0.84);
  ctx.clip();
  for (let i = 0; i < 8; i += 1) {
    const angle = (i / 8) * TAU + 0.2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(angle) * r * 0.86, Math.sin(angle) * r * 0.86);
    ctx.strokeStyle = "rgba(255, 244, 218, 0.9)";
    ctx.lineWidth = r * 0.052;
    ctx.stroke();
  }
  ctx.restore();

  circlePath(ctx, 0, 0, r * 0.09);
  ctx.fillStyle = "#fff4da";
  ctx.fill();
  circlePath(ctx, 0, 0, r * 0.84);
  ctx.strokeStyle = "rgba(255, 244, 218, 0.85)";
  ctx.lineWidth = r * 0.03;
  ctx.stroke();
}

function drawKiwiFace(ctx: CanvasRenderingContext2D, r: number) {
  circlePath(ctx, 0, 0, r);
  ctx.fillStyle = "#8f5f31";
  ctx.fill();
  circlePath(ctx, 0, 0, r * 0.94);
  ctx.fillStyle = radialFill(ctx, r * 0.94, [
    [0, "#eef7ad"],
    [0.45, "#b7e16a"],
    [0.82, "#87c94b"],
    [1, "#5ba137"],
  ]);
  ctx.fill();

  ctx.save();
  circlePath(ctx, 0, 0, r * 0.94);
  ctx.clip();
  for (let i = 0; i < 20; i += 1) {
    const angle = (i / 20) * TAU + 0.08;
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * r * 0.24, Math.sin(angle) * r * 0.24);
    ctx.lineTo(Math.cos(angle) * r * 0.94, Math.sin(angle) * r * 0.94);
    ctx.strokeStyle = "rgba(240, 250, 196, 0.42)";
    ctx.lineWidth = r * 0.022;
    ctx.stroke();
  }
  scatterSeeds(ctx, 20, 41, r * 0.48, r * 0.58, r * 0.044, "#221c14");
  ctx.restore();

  circlePath(ctx, 0, 0, r * 0.24);
  ctx.fillStyle = "#f8fadf";
  ctx.fill();
  circlePath(ctx, 0, 0, r * 0.09);
  ctx.fillStyle = "#f2f5cf";
  ctx.fill();
}

function drawDragonfruitFace(ctx: CanvasRenderingContext2D, r: number) {
  circlePath(ctx, 0, 0, r);
  ctx.fillStyle = "#e3246c";
  ctx.fill();
  circlePath(ctx, 0, 0, r * 0.9);
  ctx.fillStyle = "#ffd3e4";
  ctx.fill();
  circlePath(ctx, 0, 0, r * 0.83);
  ctx.fillStyle = radialFill(
    ctx,
    r * 0.83,
    [
      [0, "#ffffff"],
      [0.68, "#fff8fa"],
      [1, "#ffe8f1"],
    ],
    0,
    0,
  );
  ctx.fill();

  ctx.save();
  circlePath(ctx, 0, 0, r * 0.8);
  ctx.clip();
  const rand = seeded(67);
  for (let i = 0; i < 46; i += 1) {
    const angle = rand() * TAU;
    const dist = Math.sqrt(rand()) * r * 0.76;
    ctx.beginPath();
    ctx.arc(
      Math.cos(angle) * dist,
      Math.sin(angle) * dist,
      r * (0.017 + rand() * 0.018),
      0,
      TAU,
    );
    ctx.fillStyle = "#2a2630";
    ctx.fill();
  }
  ctx.restore();
}

function drawLemonFace(ctx: CanvasRenderingContext2D, r: number) {
  circlePath(ctx, 0, 0, r);
  ctx.fillStyle = "#eebc12";
  ctx.fill();
  circlePath(ctx, 0, 0, r * 0.91);
  ctx.fillStyle = "#fff4c8";
  ctx.fill();
  circlePath(ctx, 0, 0, r * 0.83);
  ctx.fillStyle = radialFill(
    ctx,
    r * 0.83,
    [
      [0, "#fff59b"],
      [0.55, "#ffe55c"],
      [1, "#ffd52d"],
    ],
    0,
    0,
  );
  ctx.fill();

  ctx.save();
  circlePath(ctx, 0, 0, r * 0.83);
  ctx.clip();
  for (let i = 0; i < 8; i += 1) {
    const angle = (i / 8) * TAU + 0.12;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(angle) * r * 0.85, Math.sin(angle) * r * 0.85);
    ctx.strokeStyle = "rgba(255, 250, 219, 0.92)";
    ctx.lineWidth = r * 0.05;
    ctx.stroke();
  }
  ctx.restore();

  circlePath(ctx, 0, 0, r * 0.085);
  ctx.fillStyle = "#fffbe4";
  ctx.fill();
  circlePath(ctx, 0, 0, r * 0.83);
  ctx.strokeStyle = "rgba(255, 250, 219, 0.85)";
  ctx.lineWidth = r * 0.03;
  ctx.stroke();
}

function drawPeachFace(ctx: CanvasRenderingContext2D, r: number) {
  circlePath(ctx, 0, 0, r);
  ctx.fillStyle = "#f06a6b";
  ctx.fill();
  circlePath(ctx, 0, 0, r * 0.91);
  ctx.fillStyle = "#ffe0ae";
  ctx.fill();
  circlePath(ctx, 0, 0, r * 0.85);
  ctx.fillStyle = radialFill(
    ctx,
    r * 0.85,
    [
      [0, "#ffe8bd"],
      [0.42, "#ffd18c"],
      [0.82, "#ffb45f"],
      [1, "#ff9d4f"],
    ],
    0,
    0,
  );
  ctx.fill();

  ctx.save();
  circlePath(ctx, 0, 0, r * 0.85);
  ctx.clip();
  for (let i = 0; i < 14; i += 1) {
    const angle = (i / 14) * TAU + 0.15;
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * r * 0.34, Math.sin(angle) * r * 0.34);
    ctx.quadraticCurveTo(
      Math.cos(angle + 0.14) * r * 0.58,
      Math.sin(angle + 0.14) * r * 0.58,
      Math.cos(angle) * r * 0.85,
      Math.sin(angle) * r * 0.85,
    );
    ctx.strokeStyle = "rgba(255, 244, 214, 0.34)";
    ctx.lineWidth = r * 0.022;
    ctx.stroke();
  }
  ctx.restore();

  // Stone
  const pit = ctx.createRadialGradient(-r * 0.1, -r * 0.12, r * 0.02, 0, 0, r * 0.36);
  pit.addColorStop(0, "#c98652");
  pit.addColorStop(0.55, "#9a5a31");
  pit.addColorStop(1, "#5e3019");
  circlePath(ctx, 0, 0, r * 0.36);
  ctx.fillStyle = pit;
  ctx.fill();
  ctx.strokeStyle = "rgba(70, 32, 14, 0.55)";
  ctx.lineWidth = r * 0.025;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.24, -2.4, -1.1);
  ctx.strokeStyle = "rgba(255, 220, 170, 0.32)";
  ctx.lineWidth = r * 0.03;
  ctx.stroke();
}

/** Draws the juicy cross-section of a fruit centred on the canvas origin. */
export function drawFruitFace(
  ctx: CanvasRenderingContext2D,
  type: FruitType,
  r: number,
) {
  ctx.save();
  switch (type) {
    case "watermelon":
      drawWatermelonFace(ctx, r);
      break;
    case "orange":
      drawOrangeFace(ctx, r);
      break;
    case "kiwi":
      drawKiwiFace(ctx, r);
      break;
    case "dragonfruit":
      drawDragonfruitFace(ctx, r);
      break;
    case "lemon":
      drawLemonFace(ctx, r);
      break;
    case "peach":
      drawPeachFace(ctx, r);
      break;
  }
  ctx.restore();
}
