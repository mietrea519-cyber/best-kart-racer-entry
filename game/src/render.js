// Drawing Coral Cove: lagoon pools on warm sand, a kerbed asphalt ribbon,
// the pale sandbar shortcut, palms and beach umbrellas, then the karts
// themselves with drivers, drift smoke, boost flames and bubble shields.

import { TRACK_WIDTH, SAMPLES, shortcutPoint } from './track.js';

const UMBRELLA = ['#ff5a4e', '#2ec4b6', '#ffd23f', '#8338ec', '#ff9f1c', '#4361ee'];
const FLAG = ['#ff5a4e', '#ffd23f', '#2ec4b6', '#ffffff'];

function ribbon(ctx, track, width, style, dash = null) {
  ctx.beginPath();
  for (let i = 0; i <= SAMPLES; i += 3) {
    const p = track[i % SAMPLES];
    const x = p.x + p.nx * width / 2, y = p.y + p.ny * width / 2;
    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  }
  for (let i = SAMPLES; i >= 0; i -= 3) {
    const p = track[i % SAMPLES];
    ctx.lineTo(p.x - p.nx * width / 2, p.y - p.ny * width / 2);
  }
  ctx.closePath();
  ctx.fillStyle = style;
  ctx.fill();
  if (dash) { ctx.setLineDash(dash); }
}

export function drawWorld(ctx, game, cam, view) {
  const { track, decor } = game;
  ctx.save();
  ctx.translate(view.w / 2 - cam.x, view.h / 2 - cam.y);

  // Sand base with soft blotches.
  ctx.fillStyle = '#f2d492';
  ctx.fillRect(cam.x - view.w / 2 - 60, cam.y - view.h / 2 - 60, view.w + 120, view.h + 120);
  ctx.fillStyle = 'rgba(232,197,120,.55)';
  for (const pool of decor.pools) {
    ctx.beginPath();
    ctx.ellipse(pool.x + 26, pool.y + 30, pool.rx * 1.06, pool.ry * 1.1, pool.rot, 0, Math.PI * 2);
    ctx.fill();
  }
  // Lagoon pools with a foam rim.
  for (const pool of decor.pools) {
    ctx.beginPath();
    ctx.ellipse(pool.x, pool.y, pool.rx, pool.ry, pool.rot, 0, Math.PI * 2);
    const g = ctx.createRadialGradient(pool.x, pool.y, 10, pool.x, pool.y, pool.rx);
    g.addColorStop(0, '#57d8d2'); g.addColorStop(0.75, '#1fa8b8'); g.addColorStop(1, '#12809a');
    ctx.fillStyle = g; ctx.fill();
    ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(pool.x - pool.rx * 0.3, pool.y - pool.ry * 0.3, pool.rx * 0.42, pool.ry * 0.3, pool.rot, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.fill();
  }

  // Sandbar shortcut under the main ribbon ends.
  ctx.beginPath();
  for (let t = 0; t <= 1.001; t += 0.03) {
    const p = shortcutPoint(track, t);
    t === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y);
  }
  ctx.lineCap = 'round';
  ctx.lineWidth = 118; ctx.strokeStyle = '#e8cf9a'; ctx.stroke();
  ctx.lineWidth = 96; ctx.strokeStyle = '#f7e3b0'; ctx.stroke();
  ctx.lineWidth = 96; ctx.strokeStyle = 'rgba(190,150,80,.35)';
  ctx.setLineDash([4, 26]); ctx.stroke(); ctx.setLineDash([]);

  // Kerbs: alternating coral and white blocks just outside the asphalt.
  for (let i = 0; i < SAMPLES; i += 6) {
    const a = track[i], b = track[(i + 6) % SAMPLES];
    ctx.fillStyle = (i / 6) % 2 ? '#ff5a4e' : '#fff7ea';
    for (const side of [1, -1]) {
      ctx.beginPath();
      ctx.moveTo(a.x + a.nx * side * (TRACK_WIDTH / 2), a.y + a.ny * side * (TRACK_WIDTH / 2));
      ctx.lineTo(b.x + b.nx * side * (TRACK_WIDTH / 2), b.y + b.ny * side * (TRACK_WIDTH / 2));
      ctx.lineTo(b.x + b.nx * side * (TRACK_WIDTH / 2 + 17), b.y + b.ny * side * (TRACK_WIDTH / 2 + 17));
      ctx.lineTo(a.x + a.nx * side * (TRACK_WIDTH / 2 + 17), a.y + a.ny * side * (TRACK_WIDTH / 2 + 17));
      ctx.closePath(); ctx.fill();
    }
  }
  ribbon(ctx, track, TRACK_WIDTH, '#3d4756');
  ribbon(ctx, track, TRACK_WIDTH - 26, '#46536a');
  // Centre dashes and edge lines.
  ctx.beginPath();
  for (let i = 0; i <= SAMPLES; i += 3) {
    const p = track[i % SAMPLES];
    i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y);
  }
  ctx.closePath();
  ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(255,247,234,.5)';
  ctx.setLineDash([26, 34]); ctx.stroke(); ctx.setLineDash([]);
  for (const side of [1, -1]) {
    ctx.beginPath();
    for (let i = 0; i <= SAMPLES; i += 3) {
      const p = track[i % SAMPLES];
      const x = p.x + p.nx * side * (TRACK_WIDTH / 2 - 7), y = p.y + p.ny * side * (TRACK_WIDTH / 2 - 7);
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.lineWidth = 5; ctx.strokeStyle = '#fff7ea'; ctx.stroke();
  }

  drawStartLine(ctx, track);
  drawGrandstand(ctx, track);
  for (const pad of game.pads) drawBoostPad(ctx, pad, game.time);
  for (const box of game.boxes) if (box.timer <= 0) drawItemBox(ctx, box, game.time);
  for (const h of game.hazards) drawHazard(ctx, h, game.time);
  for (const rock of decor.rocks) drawRock(ctx, rock);
  for (const u of decor.umbrellas) drawUmbrella(ctx, u);
  for (const f of decor.flags) drawFlag(ctx, f, game.time);

  const sorted = [...game.karts].sort((a, b) => a.y - b.y);
  for (const kart of sorted) drawKart(ctx, kart, game.time);
  for (const palm of decor.palms) drawPalm(ctx, palm, game.time);
  ctx.restore();
}

function drawStartLine(ctx, track) {
  const p = track[0];
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(Math.atan2(p.ty, p.tx));
  const rows = 8, cols = 3, w = TRACK_WIDTH / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      ctx.fillStyle = (r + c) % 2 ? '#17222e' : '#fff7ea';
      ctx.fillRect(-13 + c * 9, -TRACK_WIDTH / 2 + r * w, 9, w);
    }
  }
  ctx.restore();
  // Start gantry banner.
  const a = { x: p.x + p.nx * (TRACK_WIDTH / 2 + 26), y: p.y + p.ny * (TRACK_WIDTH / 2 + 26) };
  const b = { x: p.x - p.nx * (TRACK_WIDTH / 2 + 26), y: p.y - p.ny * (TRACK_WIDTH / 2 + 26) };
  ctx.lineWidth = 9; ctx.strokeStyle = '#07303c';
  ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(Math.atan2(p.ny, p.nx));
  ctx.fillStyle = '#ff5a4e';
  roundRect(ctx, -118, -21, 236, 42, 10); ctx.fill();
  ctx.fillStyle = '#fff7ea';
  ctx.font = '900 25px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('CORAL COVE GP', 0, 1);
  ctx.restore();
}

function drawGrandstand(ctx, track) {
  const p = track[40];
  const x = p.x + p.nx * (TRACK_WIDTH / 2 + 120), y = p.y + p.ny * (TRACK_WIDTH / 2 + 120);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.atan2(p.ty, p.tx));
  ctx.fillStyle = 'rgba(0,0,0,.18)';
  roundRect(ctx, -128, -34, 268, 92, 12); ctx.fill();
  ctx.fillStyle = '#fff7ea';
  roundRect(ctx, -136, -44, 268, 92, 12); ctx.fill();
  const crowd = ['#ff5a4e', '#2ec4b6', '#ffd23f', '#4361ee', '#ef476f', '#06d6a0'];
  for (let row = 0; row < 4; row++) {
    for (let i = 0; i < 26; i++) {
      ctx.fillStyle = crowd[(i * 7 + row * 3) % crowd.length];
      ctx.beginPath();
      ctx.arc(-122 + i * 10 + (row % 2) * 4, -30 + row * 17, 4.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.fillStyle = '#07303c';
  ctx.font = '900 19px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('TIDEPOOL TURBO GP', 0, 42);
  ctx.restore();
}

function drawBoostPad(ctx, pad, time) {
  ctx.save();
  ctx.translate(pad.x, pad.y);
  ctx.rotate(pad.angle);
  const pulse = 0.75 + Math.sin(time * 6) * 0.25;
  ctx.fillStyle = `rgba(255,159,28,${0.85 * pulse})`;
  roundRect(ctx, -34, -30, 68, 60, 10); ctx.fill();
  ctx.strokeStyle = '#fff3d6'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  for (const off of [-16, 4]) {
    ctx.beginPath();
    ctx.moveTo(off - 8, -17); ctx.lineTo(off + 9, 0); ctx.lineTo(off - 8, 17);
    ctx.stroke();
  }
  ctx.restore();
}

function drawItemBox(ctx, box, time) {
  const bob = Math.sin(time * 3.4 + box.phase) * 5;
  ctx.save();
  ctx.translate(box.x, box.y + bob);
  ctx.fillStyle = 'rgba(0,0,0,.22)';
  ctx.beginPath(); ctx.ellipse(0, 22 - bob, 20, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.rotate(Math.sin(time * 2 + box.phase) * 0.16);
  const g = ctx.createLinearGradient(-20, -20, 20, 20);
  g.addColorStop(0, '#8ff5ec'); g.addColorStop(0.55, '#2ec4b6'); g.addColorStop(1, '#118ab2');
  ctx.fillStyle = g;
  roundRect(ctx, -21, -21, 42, 42, 9); ctx.fill();
  ctx.lineWidth = 3.5; ctx.strokeStyle = '#fff7ea'; ctx.stroke();
  ctx.fillStyle = '#fff7ea';
  ctx.font = '900 30px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('?', 0, 2);
  ctx.restore();
}

function drawHazard(ctx, h, time) {
  ctx.save();
  ctx.translate(h.x, h.y);
  if (h.gull) {
    const flap = Math.sin(time * 18) * 9;
    ctx.fillStyle = 'rgba(0,0,0,.2)';
    ctx.beginPath(); ctx.ellipse(4, 16, 16, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-24, -flap); ctx.quadraticCurveTo(-8, 4, 0, 0);
    ctx.quadraticCurveTo(8, 4, 24, -flap);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(0, 0, 11, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff9f1c';
    ctx.beginPath(); ctx.moveTo(10, -2); ctx.lineTo(19, 1); ctx.lineTo(10, 4); ctx.closePath(); ctx.fill();
  } else {
    ctx.fillStyle = 'rgba(0,0,0,.25)';
    ctx.beginPath(); ctx.ellipse(2, 8, 14, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8a5a33';
    ctx.beginPath(); ctx.arc(0, 0, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#6f4525';
    for (const [dx, dy] of [[-4, -3], [4, -3], [0, 3]]) {
      ctx.beginPath(); ctx.arc(dx, dy, 2.4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = '#2e8b57'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, -12); ctx.quadraticCurveTo(6, -19, 12, -17); ctx.stroke();
  }
  ctx.restore();
}

function drawRock(ctx, rock) {
  ctx.save();
  ctx.translate(rock.x, rock.y);
  ctx.rotate(rock.rot);
  ctx.scale(rock.s, rock.s);
  ctx.fillStyle = 'rgba(0,0,0,.16)';
  ctx.beginPath(); ctx.ellipse(5, 9, 24, 11, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#9aa5ad';
  ctx.beginPath();
  ctx.moveTo(-24, 8); ctx.lineTo(-13, -13); ctx.lineTo(4, -20); ctx.lineTo(22, -6); ctx.lineTo(18, 10);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#b8c2c9';
  ctx.beginPath();
  ctx.moveTo(-13, -13); ctx.lineTo(4, -20); ctx.lineTo(10, -4); ctx.lineTo(-6, 2);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawUmbrella(ctx, u) {
  ctx.save();
  ctx.translate(u.x, u.y);
  ctx.fillStyle = 'rgba(0,0,0,.18)';
  ctx.beginPath(); ctx.ellipse(8, 12, 30, 12, 0.4, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 ? '#fff7ea' : UMBRELLA[u.hue];
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 32, (i / 6) * Math.PI * 2, ((i + 1) / 6) * Math.PI * 2);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#07303c';
  ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawFlag(ctx, f, time) {
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.strokeStyle = '#5b4636'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 16); ctx.lineTo(0, -26); ctx.stroke();
  const wave = Math.sin(time * 5 + f.x * 0.01) * 4;
  ctx.fillStyle = FLAG[f.hue];
  ctx.beginPath();
  ctx.moveTo(0, -26); ctx.quadraticCurveTo(16, -23 + wave, 30, -18 + wave);
  ctx.quadraticCurveTo(15, -13, 0, -10);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawPalm(ctx, palm, time) {
  ctx.save();
  ctx.translate(palm.x, palm.y);
  ctx.scale(palm.s, palm.s);
  ctx.fillStyle = 'rgba(0,0,0,.16)';
  ctx.beginPath(); ctx.ellipse(14, 20, 34, 13, 0.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 8; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 18);
  ctx.quadraticCurveTo(Math.cos(palm.lean) * 10, -6, Math.cos(palm.lean) * 20, -26);
  ctx.stroke();
  const topX = Math.cos(palm.lean) * 20, topY = -26;
  ctx.strokeStyle = '#1d9e75'; ctx.lineWidth = 6;
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + Math.sin(time * 1.4 + palm.x) * 0.05;
    ctx.beginPath();
    ctx.moveTo(topX, topY);
    ctx.quadraticCurveTo(
      topX + Math.cos(a) * 26, topY + Math.sin(a) * 18 - 12,
      topX + Math.cos(a) * 44, topY + Math.sin(a) * 30 + 8);
    ctx.stroke();
  }
  ctx.fillStyle = '#6f4525';
  for (const [dx, dy] of [[-6, 4], [6, 5], [0, 9]]) {
    ctx.beginPath(); ctx.arc(topX + dx, topY + dy, 5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

export function drawKart(ctx, kart, time) {
  for (const s of kart.smoke) {
    ctx.fillStyle = s.sand ? `rgba(232,207,154,${s.life})` : `rgba(240,244,248,${s.life * 0.85})`;
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r + (0.55 - s.life) * 16, 0, Math.PI * 2); ctx.fill();
  }
  ctx.save();
  ctx.translate(kart.x, kart.y);
  ctx.fillStyle = 'rgba(0,0,0,.3)';
  ctx.beginPath(); ctx.ellipse(4, 9, 27, 15, kart.angle, 0, Math.PI * 2); ctx.fill();
  ctx.rotate(kart.angle);

  if (kart.boost > 0) {
    const flame = 26 + Math.sin(time * 42 + kart.id) * 9;
    const g = ctx.createLinearGradient(-22, 0, -22 - flame, 0);
    g.addColorStop(0, '#fff3d6'); g.addColorStop(0.4, '#ffb703'); g.addColorStop(1, 'rgba(255,90,78,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-20, -9); ctx.lineTo(-22 - flame, 0); ctx.lineTo(-20, 9);
    ctx.closePath(); ctx.fill();
  }

  // Wheels, front pair turned with the steering.
  ctx.fillStyle = '#17222e';
  for (const [wx, wy, front] of [[15, -17, 1], [15, 17, 1], [-15, -18, 0], [-15, 18, 0]]) {
    ctx.save();
    ctx.translate(wx, wy);
    if (front) ctx.rotate(kart.steerVis * 0.45);
    roundRect(ctx, -8, -5.5, 16, 11, 4); ctx.fill();
    ctx.fillStyle = '#cfd8dc';
    ctx.beginPath(); ctx.arc(0, 0, 3.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#17222e';
    ctx.restore();
  }

  // Body: nose cone, side pods, seat and rear wing in team colours.
  ctx.fillStyle = kart.body;
  ctx.beginPath();
  ctx.moveTo(30, 0); ctx.quadraticCurveTo(26, -13, 8, -14);
  ctx.lineTo(-16, -15); ctx.quadraticCurveTo(-26, -14, -26, 0);
  ctx.quadraticCurveTo(-26, 14, -16, 15); ctx.lineTo(8, 14);
  ctx.quadraticCurveTo(26, 13, 30, 0);
  ctx.closePath(); ctx.fill();
  ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(7,48,60,.55)'; ctx.stroke();
  ctx.fillStyle = kart.trim;
  ctx.beginPath();
  ctx.moveTo(29, 0); ctx.quadraticCurveTo(20, -8, 6, -8); ctx.lineTo(6, 8);
  ctx.quadraticCurveTo(20, 8, 29, 0);
  ctx.closePath(); ctx.fill();
  roundRect(ctx, -30, -20, 9, 40, 4); ctx.fill(); // rear wing
  ctx.fillStyle = 'rgba(255,255,255,.85)';
  ctx.font = '900 13px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(kart.id + 1), 16, 1);

  // Driver: suit, arms to the wheel, helmet with visor stripe.
  ctx.fillStyle = kart.trim;
  ctx.beginPath(); ctx.ellipse(-6, 0, 11, 10, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = kart.trim; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-2, -8); ctx.lineTo(7, -6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-2, 8); ctx.lineTo(7, 6); ctx.stroke();
  ctx.strokeStyle = '#17222e'; ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.arc(9, 0, 6.5, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = kart.helmet;
  ctx.beginPath(); ctx.arc(-7, 0, 9.5, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(7,48,60,.5)'; ctx.stroke();
  ctx.fillStyle = kart.body;
  ctx.beginPath(); ctx.arc(-7, 0, 9.5, -0.7, 0.7); ctx.lineTo(-7, 0); ctx.closePath(); ctx.fill();

  if (kart.drift > 0.05) {
    ctx.fillStyle = kart.drift > 0.85 ? '#ffb703' : '#57d8d2';
    for (const wy of [-18, 18]) {
      ctx.beginPath(); ctx.arc(-16, wy, 4 + kart.drift * 3, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();

  if (kart.shield > 0) {
    ctx.save();
    ctx.translate(kart.x, kart.y);
    const r = 40 + Math.sin(time * 5 + kart.id) * 3;
    const g = ctx.createRadialGradient(-12, -12, 6, 0, 0, r);
    g.addColorStop(0, 'rgba(255,255,255,.5)');
    g.addColorStop(0.7, 'rgba(127,231,220,.18)');
    g.addColorStop(1, 'rgba(127,231,220,.45)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(220,255,250,.85)'; ctx.stroke();
    ctx.restore();
  }
  if (kart.spin > 0) {
    ctx.save();
    ctx.translate(kart.x, kart.y - 34);
    ctx.fillStyle = '#ffd23f';
    ctx.font = '900 19px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('✦ ✦ ✦', 0, Math.sin(time * 9) * 3);
    ctx.restore();
  }
  // Name plate so rivals read at a glance.
  ctx.save();
  ctx.translate(kart.x, kart.y - 36);
  ctx.font = '800 13px "Trebuchet MS", sans-serif';
  const w = ctx.measureText(kart.name).width + 16;
  ctx.fillStyle = kart.isPlayer ? 'rgba(255,90,78,.92)' : 'rgba(7,48,60,.72)';
  roundRect(ctx, -w / 2, -11, w, 20, 10); ctx.fill();
  ctx.fillStyle = '#fff7ea';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(kart.name, 0, 0);
  ctx.restore();
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
