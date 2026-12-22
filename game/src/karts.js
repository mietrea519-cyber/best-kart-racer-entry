// The eight racers of the Tidepool Turbo GP and the kart driving model:
// grip, drifting with a mini-turbo charge, off-road drag, spins and boosts.

import { pointAt, nearestIndex, onShortcut, SAMPLES, TRACK_WIDTH } from './track.js';

export const RACERS = [
  { name: 'YOU', body: '#ff5a4e', trim: '#ffd23f', helmet: '#fff3d6', skill: 1.0 },
  { name: 'Marnie', body: '#2ec4b6', trim: '#07303c', helmet: '#ff8fab', skill: 0.985 },
  { name: 'Brine', body: '#4361ee', trim: '#ffffff', helmet: '#ffd23f', skill: 0.975 },
  { name: 'Pippa', body: '#ff9f1c', trim: '#7f4f24', helmet: '#2ec4b6', skill: 0.968 },
  { name: 'Otto', body: '#8338ec', trim: '#ffbe0b', helmet: '#ffffff', skill: 0.96 },
  { name: 'Suki', body: '#ef476f', trim: '#ffffff', helmet: '#118ab2', skill: 0.952 },
  { name: 'Marlin', body: '#06d6a0', trim: '#07303c', helmet: '#ff5a4e', skill: 0.944 },
  { name: 'Gertie', body: '#ffd23f', trim: '#4361ee', helmet: '#8338ec', skill: 0.936 },
];

export function makeKarts(track) {
  return RACERS.map((r, i) => {
    const row = Math.floor(i / 2), col = i % 2;
    const gridIndex = -14 - row * 13;
    const spot = pointAt(track, gridIndex, col === 0 ? -42 : 42);
    return {
      ...r, id: i, isPlayer: i === 0,
      x: spot.x, y: spot.y, angle: spot.angle,
      vx: 0, vy: 0, steerVis: 0,
      index: ((gridIndex % SAMPLES) + SAMPLES) % SAMPLES,
      progress: gridIndex, place: i + 1, lap: 1,
      item: null, roulette: 0, boost: 0, shield: 0, spin: 0,
      drift: 0, driftDir: 0, offroad: false, finished: false, finishTime: 0,
      lapStart: 0, bestLap: 0, lastLap: 0, aiOffset: (i - 3.5) * 13,
      aiItemTimer: 2 + i, wobble: i * 1.7, smoke: [],
    };
  });
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export function angleDelta(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

// control = { throttle: -1..1, steer: -1..1, drift: bool }
export function driveKart(kart, control, dt, track, raceTime) {
  const dirX = Math.cos(kart.angle), dirY = Math.sin(kart.angle);
  let fwd = kart.vx * dirX + kart.vy * dirY;
  const near = nearestIndex(track, kart.x, kart.y, kart.index);
  let delta = near.index - kart.index;
  if (delta > SAMPLES / 2) delta -= SAMPLES;
  if (delta < -SAMPLES / 2) delta += SAMPLES;
  kart.progress += clamp(delta, -8, 8);
  kart.index = near.index;
  const lapBefore = kart.lap;
  kart.lap = clamp(Math.floor(kart.progress / SAMPLES) + 1, 1, 99);
  if (kart.lap > lapBefore && raceTime > 0) {
    kart.lastLap = raceTime - kart.lapStart;
    if (!kart.bestLap || kart.lastLap < kart.bestLap) kart.bestLap = kart.lastLap;
    kart.lapStart = raceTime;
  }
  kart.offroad = near.dist > TRACK_WIDTH / 2 && !onShortcut(track, kart.x, kart.y);

  if (kart.spin > 0) {
    kart.spin -= dt;
    kart.angle += dt * 11 * (kart.spin > 0.35 ? 1 : 0.4);
    kart.vx *= Math.pow(0.12, dt); kart.vy *= Math.pow(0.12, dt);
    return;
  }

  const boosting = kart.boost > 0;
  if (boosting) kart.boost -= dt;
  if (kart.shield > 0) kart.shield -= dt;

  const topSpeed = (kart.offroad ? 235 : 468) * (kart.isPlayer ? 1 : kart.skill) + (boosting ? 205 : 0);
  const accel = boosting ? 560 : 355;
  if (control.throttle > 0) fwd += accel * control.throttle * dt * (fwd < topSpeed ? 1 : 0.12);
  else if (control.throttle < 0) fwd += (fwd > 12 ? -520 : -190) * dt;
  fwd -= fwd * (kart.offroad ? 0.85 : 0.32) * dt;
  if (!boosting && fwd > topSpeed) fwd = Math.max(topSpeed, fwd - 300 * dt);
  fwd = clamp(fwd, -150, 700);

  const drifting = control.drift && Math.abs(control.steer) > 0.1 && fwd > 215;
  if (drifting) {
    if (!kart.drift) kart.driftDir = Math.sign(control.steer);
    kart.drift = Math.min(1.6, kart.drift + dt);
  } else if (kart.drift > 0) {
    if (kart.drift > 0.85) kart.boost = Math.max(kart.boost, 0.85);       // orange mini-turbo
    else if (kart.drift > 0.4) kart.boost = Math.max(kart.boost, 0.45);   // blue mini-turbo
    kart.drift = 0;
  }
  const turnRate = (drifting ? 2.65 : 2.05) * clamp(Math.abs(fwd) / 260, 0, 1) * Math.sign(fwd || 1);
  kart.angle += control.steer * turnRate * dt * (drifting ? 1.12 : 1);
  kart.steerVis += (control.steer - kart.steerVis) * Math.min(1, dt * 10);

  // Grip: velocity chases the heading; drifting loosens it into a slide.
  const grip = drifting ? 2.1 : 7.5;
  const wantX = Math.cos(kart.angle) * fwd, wantY = Math.sin(kart.angle) * fwd;
  const blend = 1 - Math.exp(-grip * dt);
  kart.vx += (wantX - kart.vx) * blend;
  kart.vy += (wantY - kart.vy) * blend;
  kart.x += kart.vx * dt;
  kart.y += kart.vy * dt;
  kart.speed = Math.hypot(kart.vx, kart.vy);

  if ((drifting || kart.offroad) && kart.speed > 130 && Math.random() < 0.75) {
    kart.smoke.push({
      x: kart.x - Math.cos(kart.angle) * 20, y: kart.y - Math.sin(kart.angle) * 20,
      r: 5 + Math.random() * 7, life: 0.55, sand: kart.offroad,
    });
  }
  kart.smoke = kart.smoke.filter((s) => (s.life -= dt) > 0);
}

export function kartCollisions(karts) {
  for (let i = 0; i < karts.length; i++) {
    for (let j = i + 1; j < karts.length; j++) {
      const a = karts[i], b = karts[j];
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
      if (d > 0.01 && d < 42) {
        const push = (42 - d) / 2, ux = dx / d, uy = dy / d;
        a.x -= ux * push; a.y -= uy * push;
        b.x += ux * push; b.y += uy * push;
        const bump = 46;
        a.vx -= ux * bump; a.vy -= uy * bump;
        b.vx += ux * bump; b.vy += uy * bump;
      }
    }
  }
}

export function rankKarts(karts) {
  const order = [...karts].sort((a, b) =>
    (b.finished - a.finished) || (a.finishTime && b.finishTime ? a.finishTime - b.finishTime : b.progress - a.progress));
  order.forEach((k, i) => { k.place = i + 1; });
  return order;
}
