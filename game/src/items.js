// Item boxes and the four tidepool tricks: a starfruit turbo, a dropped
// coconut, a bubble shield, and a gull that dives on the racer ahead.
// Trailing racers draw stronger items, so comebacks stay alive to the line.

export const ITEMS = {
  turbo: { label: 'STARFRUIT TURBO', icon: '★', color: '#ffd23f' },
  coconut: { label: 'COCONUT', icon: '●', color: '#8a5a33' },
  bubble: { label: 'BUBBLE SHIELD', icon: '○', color: '#7fe7dc' },
  gull: { label: 'GULL STRIKE', icon: '⌒', color: '#ffffff' },
};

export function rollItem(place) {
  const r = Math.random();
  if (place <= 2) return r < 0.42 ? 'coconut' : r < 0.78 ? 'bubble' : 'turbo';
  if (place <= 5) return r < 0.4 ? 'turbo' : r < 0.65 ? 'gull' : r < 0.85 ? 'bubble' : 'coconut';
  return r < 0.52 ? 'turbo' : r < 0.82 ? 'gull' : 'bubble';
}

export function updateItemBoxes(boxes, karts, dt, events) {
  for (const box of boxes) {
    if (box.timer > 0) { box.timer -= dt; continue; }
    for (const kart of karts) {
      if (kart.item || kart.roulette > 0 || kart.finished) continue;
      if ((kart.x - box.x) ** 2 + (kart.y - box.y) ** 2 < 34 ** 2) {
        box.timer = 6;
        kart.roulette = 0.85;
        if (kart.isPlayer) events.push({ type: 'pickup' });
        break;
      }
    }
  }
  for (const kart of karts) {
    if (kart.roulette > 0) {
      kart.roulette -= dt;
      if (kart.roulette <= 0) {
        kart.item = rollItem(kart.place);
        if (kart.isPlayer) events.push({ type: 'itemReady', item: kart.item });
      }
    }
  }
}

export function useItem(kart, karts, hazards, events) {
  if (!kart.item || kart.spin > 0) return false;
  const item = kart.item;
  kart.item = null;
  if (item === 'turbo') {
    kart.boost = Math.max(kart.boost, 1.9);
  } else if (item === 'bubble') {
    kart.shield = 9;
  } else if (item === 'coconut') {
    hazards.push({
      x: kart.x - Math.cos(kart.angle) * 44,
      y: kart.y - Math.sin(kart.angle) * 44,
      owner: kart.id, age: 0,
    });
  } else if (item === 'gull') {
    const ahead = karts
      .filter((k) => k !== kart && k.progress > kart.progress && !k.finished)
      .sort((a, b) => a.progress - b.progress)[0];
    if (ahead) hazards.push({ gull: true, x: kart.x, y: kart.y, target: ahead.id, owner: kart.id, age: 0 });
    else kart.boost = Math.max(kart.boost, 1.2);
  }
  events.push({ type: 'useItem', item, byPlayer: kart.isPlayer });
  return true;
}

export function hitKart(kart, events, source) {
  if (kart.shield > 0) {
    kart.shield = 0;
    events.push({ type: 'shieldPop', kart });
    return false;
  }
  if (kart.spin <= 0) {
    kart.spin = 1.15;
    kart.boost = 0;
    kart.drift = 0;
    events.push({ type: 'spin', kart, source });
  }
  return true;
}

export function updateHazards(hazards, karts, dt, events) {
  for (let i = hazards.length - 1; i >= 0; i--) {
    const h = hazards[i];
    h.age += dt;
    if (h.gull) {
      const target = karts[h.target];
      const dx = target.x - h.x, dy = target.y - h.y, d = Math.hypot(dx, dy);
      h.x += (dx / (d || 1)) * 640 * dt;
      h.y += (dy / (d || 1)) * 640 * dt;
      if (d < 30 || h.age > 6) {
        if (d < 44) hitKart(target, events, 'gull');
        hazards.splice(i, 1);
      }
      continue;
    }
    if (h.age > 26) { hazards.splice(i, 1); continue; }
    for (const kart of karts) {
      if (h.age < 0.7 && kart.id === h.owner) continue;
      if ((kart.x - h.x) ** 2 + (kart.y - h.y) ** 2 < 30 ** 2) {
        hitKart(kart, events, 'coconut');
        hazards.splice(i, 1);
        break;
      }
    }
  }
}

export function updateBoostPads(pads, karts, dt, events) {
  for (const pad of pads) {
    if (pad.cool > 0) pad.cool -= dt;
    for (const kart of karts) {
      if ((kart.x - pad.x) ** 2 + (kart.y - pad.y) ** 2 < 46 ** 2 && kart.boost < 0.55) {
        kart.boost = 0.85;
        if (kart.isPlayer && pad.cool <= 0) events.push({ type: 'pad' });
        pad.cool = 1.2;
      }
    }
  }
}
