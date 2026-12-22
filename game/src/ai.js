// Rival drivers: each follows the racing line with a personal lateral
// offset, brakes for hairpins, drifts the long bends, dodges coconuts,
// takes the sandbar shortcut sometimes, and spends items with intent.

import { pointAt, shortcutPoint, SAMPLES, SHORTCUT } from './track.js';
import { angleDelta } from './karts.js';
import { useItem } from './items.js';

export function aiControl(kart, track, hazards, dt, events, karts, playerProgress) {
  const speed = kart.speed || 0;
  const lookAhead = 26 + speed * 0.075;
  kart.wobble += dt * 0.55;
  let lateral = kart.aiOffset + Math.sin(kart.wobble) * 26;

  // Dodge dropped coconuts sitting near the line.
  for (const h of hazards) {
    if (h.gull) continue;
    const dx = h.x - kart.x, dy = h.y - kart.y;
    const aheadDist = dx * Math.cos(kart.angle) + dy * Math.sin(kart.angle);
    if (aheadDist > 20 && aheadDist < 150 && Math.abs(dx * -Math.sin(kart.angle) + dy * Math.cos(kart.angle)) < 46) {
      lateral += (kart.aiOffset >= 0 ? -1 : 1) * 58;
    }
  }

  // A couple of rivals gamble on the sandbar shortcut each lap.
  const frac = ((kart.progress % SAMPLES) + SAMPLES) % SAMPLES / SAMPLES;
  const shortcutter = kart.id === 2 || kart.id === 5;
  if (shortcutter && frac > SHORTCUT.from - 0.008 && frac < SHORTCUT.from + 0.03) kart.onSandbar = true;
  if (frac > SHORTCUT.to - 0.03 || frac < SHORTCUT.from - 0.06) kart.onSandbar = false;
  let target;
  if (kart.onSandbar) {
    // Aim at the first point of the sandbar well ahead of the kart, so a
    // wide entry never turns into orbiting a target that is too close.
    target = pointAt(track, (SHORTCUT.to + 0.02) * SAMPLES, 0);
    for (let s = 0; s <= 1; s += 0.05) {
      const p = shortcutPoint(track, s);
      const ahead = (p.x - kart.x) * Math.cos(kart.angle) + (p.y - kart.y) * Math.sin(kart.angle);
      if (ahead > 60 && Math.hypot(p.x - kart.x, p.y - kart.y) > 200) { target = p; break; }
    }
  } else {
    target = pointAt(track, kart.index + lookAhead, lateral);
  }

  const want = Math.atan2(target.y - kart.y, target.x - kart.x);
  const diff = angleDelta(want, kart.angle);
  const steer = Math.max(-1, Math.min(1, diff * 2.6));

  const curveAhead = track[(kart.index + 34) % SAMPLES].curve;
  // Gentle rubber-banding keeps the pack honest without feeling scripted.
  const gap = kart.progress - playerProgress;
  const band = gap > 260 ? 0.955 : gap < -340 ? 1.045 : 1;
  let throttle = 1;
  const cornerSpeed = 470 * kart.skill * band * (curveAhead > 0.62 ? 0.58 : curveAhead > 0.4 ? 0.76 : 1);
  if (speed > cornerSpeed + 26) throttle = -0.55;
  else if (Math.abs(diff) > 0.85 && speed > 300) throttle = 0.15;

  const drift = Math.abs(diff) > 0.34 && speed > 300 && curveAhead > 0.3;

  kart.aiItemTimer -= dt;
  if (kart.item && kart.aiItemTimer <= 0) {
    const sensible =
      kart.item === 'turbo' ? Math.abs(diff) < 0.35 :
      kart.item === 'gull' ? kart.place > 1 :
      kart.item === 'coconut' ? kart.place < 8 :
      true;
    if (sensible && useItem(kart, karts, hazards, events)) {
      kart.aiItemTimer = 2.5 + Math.random() * 3.5;
    } else {
      kart.aiItemTimer = 0.6;
    }
  }
  return { throttle, steer, drift };
}
