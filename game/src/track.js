// Coral Cove Circuit: a closed spline ribbon, its racing line, item rows,
// boost pads, the sandbar shortcut, and seeded seaside decoration.

export const TRACK_WIDTH = 176;
export const SAMPLES = 720;
export const TOTAL_LAPS = 3;

const CONTROL = [
  [0, -920], [620, -880], [1120, -560], [1010, -60], [1240, 420],
  [830, 800], [260, 660], [-160, 920], [-760, 760], [-1160, 340],
  [-940, -160], [-1210, -620], [-640, -870],
];

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return [
    0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

export function buildTrack() {
  const pts = [];
  const n = CONTROL.length;
  for (let i = 0; i < SAMPLES; i++) {
    const f = (i / SAMPLES) * n;
    const seg = Math.floor(f) % n;
    const [x, y] = catmull(
      CONTROL[(seg + n - 1) % n], CONTROL[seg],
      CONTROL[(seg + 1) % n], CONTROL[(seg + 2) % n], f - Math.floor(f));
    pts.push({ x, y, tx: 0, ty: 0, nx: 0, ny: 0, curve: 0 });
  }
  for (let i = 0; i < SAMPLES; i++) {
    const a = pts[(i + SAMPLES - 2) % SAMPLES], b = pts[(i + 2) % SAMPLES], p = pts[i];
    const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
    p.tx = dx / len; p.ty = dy / len; p.nx = -p.ty; p.ny = p.tx;
    const ahead = pts[(i + 26) % SAMPLES];
    p.curve = Math.abs(Math.atan2(ahead.y - p.y, ahead.x - p.x) - Math.atan2(p.ty, p.tx));
  }
  return pts;
}

export const wrapIndex = (i) => ((Math.round(i) % SAMPLES) + SAMPLES) % SAMPLES;

export function pointAt(track, index, lateral = 0) {
  const p = track[wrapIndex(index)];
  return { x: p.x + p.nx * lateral, y: p.y + p.ny * lateral, angle: Math.atan2(p.ty, p.tx) };
}

// Nearest spline sample near a kart's last known index (windowed, cheap).
export function nearestIndex(track, x, y, hint) {
  let best = hint, bestD = Infinity;
  for (let d = -46; d <= 46; d++) {
    const i = wrapIndex(hint + d), p = track[i];
    const dist = (p.x - x) ** 2 + (p.y - y) ** 2;
    if (dist < bestD) { bestD = dist; best = i; }
  }
  return { index: best, dist: Math.sqrt(bestD) };
}

export function distanceToTrack(track, x, y) {
  let best = Infinity;
  for (let i = 0; i < SAMPLES; i += 6) {
    const p = track[i];
    best = Math.min(best, (p.x - x) ** 2 + (p.y - y) ** 2);
  }
  return Math.sqrt(best);
}

// The sandbar shortcut: a pale packed-sand chord cutting the south hairpin.
// Slower surface, shorter line, two boost pads reward the brave.
export const SHORTCUT = { from: 0.405, to: 0.545 };
export function shortcutPoint(track, t) {
  const a = track[wrapIndex(SHORTCUT.from * SAMPLES)];
  const b = track[wrapIndex(SHORTCUT.to * SAMPLES)];
  const bow = Math.sin(t * Math.PI) * 130;
  return {
    x: a.x + (b.x - a.x) * t + bow * 0.35,
    y: a.y + (b.y - a.y) * t - bow,
  };
}
export function onShortcut(track, x, y) {
  for (let t = 0; t <= 1.001; t += 0.04) {
    const p = shortcutPoint(track, t);
    if ((p.x - x) ** 2 + (p.y - y) ** 2 < 62 ** 2) return true;
  }
  return false;
}

export const ITEM_ROWS = [0.10, 0.27, 0.44, 0.61, 0.78, 0.88];
export const BOOST_PADS = [
  { at: 0.035, lat: 0 }, { at: 0.215, lat: -38 }, { at: 0.36, lat: 34 },
  { at: 0.475, lat: 0, shortcut: 0.35 }, { at: 0.505, lat: 0, shortcut: 0.68 },
  { at: 0.69, lat: -34 }, { at: 0.855, lat: 30 },
];

export function makeItemBoxes(track) {
  const boxes = [];
  for (const frac of ITEM_ROWS) {
    for (const lat of [-52, 0, 52]) {
      const p = pointAt(track, frac * SAMPLES, lat);
      boxes.push({ x: p.x, y: p.y, timer: 0, phase: Math.random() * Math.PI * 2 });
    }
  }
  return boxes;
}

export function makeBoostPads(track) {
  return BOOST_PADS.map((pad) => {
    const p = pad.shortcut !== undefined
      ? shortcutPoint(track, pad.shortcut)
      : pointAt(track, pad.at * SAMPLES, pad.lat);
    const q = pointAt(track, pad.at * SAMPLES, 0);
    return { x: p.x, y: p.y, angle: q.angle, cool: 0 };
  });
}

// Deterministic decoration so every visit to Coral Cove looks the same.
export function makeDecor(track) {
  let seed = 20261222;
  const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
  const decor = { palms: [], rocks: [], pools: [], umbrellas: [], flags: [] };
  let guard = 0;
  while (decor.palms.length < 90 && guard++ < 4000) {
    const x = (rnd() - 0.5) * 3300, y = (rnd() - 0.5) * 2600;
    if (distanceToTrack(track, x, y) > 150) decor.palms.push({ x, y, s: 0.75 + rnd() * 0.7, lean: rnd() * Math.PI * 2 });
  }
  guard = 0;
  while (decor.rocks.length < 46 && guard++ < 3000) {
    const x = (rnd() - 0.5) * 3300, y = (rnd() - 0.5) * 2600;
    if (distanceToTrack(track, x, y) > 128) decor.rocks.push({ x, y, s: 0.6 + rnd() * 1.15, rot: rnd() * Math.PI });
  }
  guard = 0;
  while (decor.pools.length < 26 && guard++ < 3000) {
    const x = (rnd() - 0.5) * 3200, y = (rnd() - 0.5) * 2500;
    if (distanceToTrack(track, x, y) > 230) decor.pools.push({ x, y, rx: 90 + rnd() * 190, ry: 46 + rnd() * 80, rot: rnd() * Math.PI });
  }
  guard = 0;
  while (decor.umbrellas.length < 22 && guard++ < 3000) {
    const x = (rnd() - 0.5) * 3200, y = (rnd() - 0.5) * 2500;
    const d = distanceToTrack(track, x, y);
    if (d > 150 && d < 420) decor.umbrellas.push({ x, y, hue: Math.floor(rnd() * 6) });
  }
  for (let i = 0; i < SAMPLES; i += 60) {
    const p = pointAt(track, i, TRACK_WIDTH / 2 + 34);
    decor.flags.push({ x: p.x, y: p.y, hue: (i / 60) % 4 });
  }
  return decor;
}
