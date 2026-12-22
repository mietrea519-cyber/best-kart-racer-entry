// Everything drawn over the race: position and lap counters, the item slot,
// live standings, the course minimap, countdown lights, the title screen
// over the starting grid, and the win / loss results board.

import { roundRect } from './render.js';
import { ITEMS } from './items.js';
import { TOTAL_LAPS } from './track.js';

export const START_BUTTON = { x: 92, y: 512, w: 300, h: 66 };
export const AGAIN_BUTTON = { x: 490, y: 590, w: 300, h: 60 };

export function formatTime(t) {
  if (!t || t < 0) return '--:--.-';
  const m = Math.floor(t / 60), s = t - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
}
const ordinal = (n) => n + (['th', 'st', 'nd', 'rd'][n % 10 > 3 || (n % 100 >= 11 && n % 100 <= 13) ? 0 : n % 10]);

function panel(ctx, x, y, w, h, fill = 'rgba(7,48,60,.82)') {
  ctx.fillStyle = fill;
  roundRect(ctx, x, y, w, h, 16); ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,247,234,.35)'; ctx.stroke();
}

export function drawHud(ctx, game, view) {
  const player = game.karts[0];
  ctx.save();
  ctx.textBaseline = 'middle';

  // Position + lap, top left.
  panel(ctx, 22, 20, 238, 104);
  ctx.fillStyle = '#ffd23f';
  ctx.font = '900 58px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(ordinal(player.place), 42, 62);
  ctx.fillStyle = '#fff7ea';
  ctx.font = '800 15px "Trebuchet MS", sans-serif';
  ctx.fillText(`of ${game.karts.length} racers`, 44, 102);
  ctx.font = '900 30px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`LAP ${Math.min(player.lap, TOTAL_LAPS)}/${TOTAL_LAPS}`, 244, 52);
  ctx.font = '700 16px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#bfe9ec';
  ctx.fillText(formatTime(game.raceTime), 244, 84);
  ctx.fillText(`best ${formatTime(player.bestLap)}`, 244, 106);

  // Item slot, top centre.
  panel(ctx, view.w / 2 - 74, 20, 148, 104);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#bfe9ec';
  ctx.font = '800 13px "Trebuchet MS", sans-serif';
  ctx.fillText('ITEM  [SPACE]', view.w / 2, 42);
  if (player.roulette > 0) {
    const icons = Object.values(ITEMS);
    const shown = icons[Math.floor(game.time * 14) % icons.length];
    ctx.fillStyle = shown.color;
    ctx.font = '900 46px "Trebuchet MS", sans-serif';
    ctx.fillText(shown.icon, view.w / 2, 84);
  } else if (player.item) {
    const item = ITEMS[player.item];
    ctx.fillStyle = item.color;
    ctx.font = '900 46px "Trebuchet MS", sans-serif';
    ctx.fillText(item.icon, view.w / 2, 80);
    ctx.fillStyle = '#fff7ea';
    ctx.font = '800 12px "Trebuchet MS", sans-serif';
    ctx.fillText(item.label, view.w / 2, 110);
  } else {
    ctx.fillStyle = 'rgba(255,247,234,.4)';
    ctx.font = '900 40px "Trebuchet MS", sans-serif';
    ctx.fillText('?', view.w / 2, 84);
  }

  // Live standings, right.
  panel(ctx, view.w - 196, 20, 174, 252);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd23f';
  ctx.font = '900 15px "Trebuchet MS", sans-serif';
  ctx.fillText('STANDINGS', view.w - 178, 44);
  game.order.forEach((kart, i) => {
    const y = 72 + i * 25;
    if (kart.isPlayer) {
      ctx.fillStyle = 'rgba(255,90,78,.85)';
      roundRect(ctx, view.w - 186, y - 11, 154, 22, 8); ctx.fill();
    }
    ctx.fillStyle = kart.body;
    ctx.beginPath(); ctx.arc(view.w - 168, y, 7, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 1.5; ctx.strokeStyle = '#fff7ea'; ctx.stroke();
    ctx.fillStyle = '#fff7ea';
    ctx.font = '800 15px "Trebuchet MS", sans-serif';
    ctx.fillText(`${i + 1}. ${kart.name}`, view.w - 154, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#bfe9ec';
    ctx.font = '700 12px "Trebuchet MS", sans-serif';
    ctx.fillText(kart.finished ? 'FIN' : `L${Math.min(kart.lap, TOTAL_LAPS)}`, view.w - 40, y);
    ctx.textAlign = 'left';
  });

  // Speed + drift charge, bottom right.
  panel(ctx, view.w - 196, view.h - 118, 174, 96);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff7ea';
  ctx.font = '900 40px "Trebuchet MS", sans-serif';
  ctx.fillText(String(Math.round((player.speed || 0) * 0.32)), view.w - 109, view.h - 84);
  ctx.font = '800 12px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#bfe9ec';
  ctx.fillText('KM/H', view.w - 109, view.h - 58);
  ctx.fillStyle = 'rgba(255,247,234,.25)';
  roundRect(ctx, view.w - 178, view.h - 44, 138, 10, 5); ctx.fill();
  if (player.drift > 0.02 || player.boost > 0) {
    ctx.fillStyle = player.boost > 0 ? '#ffb703' : player.drift > 0.85 ? '#ffb703' : '#57d8d2';
    const frac = player.boost > 0 ? 1 : Math.min(1, player.drift / 0.85);
    roundRect(ctx, view.w - 178, view.h - 44, 138 * frac, 10, 5); ctx.fill();
  }
  ctx.font = '700 11px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#bfe9ec';
  ctx.fillText(player.boost > 0 ? 'BOOST!' : 'DRIFT CHARGE', view.w - 109, view.h - 29);

  drawMinimap(ctx, game, 22, view.h - 196, 196, 174);

  if (game.banner && game.banner.timer > 0) {
    const a = Math.min(1, game.banner.timer);
    ctx.globalAlpha = a;
    ctx.textAlign = 'center';
    ctx.font = '900 54px "Trebuchet MS", sans-serif';
    ctx.lineWidth = 10; ctx.strokeStyle = 'rgba(7,48,60,.85)';
    ctx.strokeText(game.banner.text, view.w / 2, 196);
    ctx.fillStyle = game.banner.color || '#ffd23f';
    ctx.fillText(game.banner.text, view.w / 2, 196);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function drawMinimap(ctx, game, x, y, w, h) {
  panel(ctx, x, y, w, h, 'rgba(7,48,60,.72)');
  const sx = (wx) => x + w / 2 + wx * 0.062;
  const sy = (wy) => y + h / 2 + wy * 0.062;
  ctx.beginPath();
  game.track.forEach((p, i) => {
    i === 0 ? ctx.moveTo(sx(p.x), sy(p.y)) : ctx.lineTo(sx(p.x), sy(p.y));
  });
  ctx.closePath();
  ctx.lineWidth = 11; ctx.strokeStyle = '#46536a'; ctx.stroke();
  ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,247,234,.8)';
  ctx.setLineDash([5, 6]); ctx.stroke(); ctx.setLineDash([]);
  const start = game.track[0];
  ctx.fillStyle = '#fff7ea';
  ctx.fillRect(sx(start.x) - 6, sy(start.y) - 2, 12, 4);
  for (const kart of game.karts) {
    ctx.fillStyle = kart.body;
    ctx.beginPath();
    ctx.arc(sx(kart.x), sy(kart.y), kart.isPlayer ? 6 : 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 1.6; ctx.strokeStyle = '#fff7ea'; ctx.stroke();
  }
  ctx.fillStyle = '#bfe9ec';
  ctx.font = '800 11px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('CORAL COVE', x + 12, y + 16);
}

export function drawCountdown(ctx, game, view) {
  const t = game.countdown;
  const stage = t > 2 ? '3' : t > 1 ? '2' : t > 0 ? '1' : 'GO!';
  ctx.save();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (let i = 0; i < 3; i++) {
    const lit = t <= 3 - i;
    ctx.fillStyle = lit ? (stage === 'GO!' ? '#06d6a0' : '#ff5a4e') : 'rgba(7,48,60,.55)';
    ctx.beginPath();
    ctx.arc(view.w / 2 - 70 + i * 70, 168, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = '#fff7ea'; ctx.stroke();
  }
  ctx.font = '900 110px "Trebuchet MS", sans-serif';
  ctx.lineWidth = 16; ctx.strokeStyle = 'rgba(7,48,60,.9)';
  ctx.strokeText(stage, view.w / 2, 300);
  ctx.fillStyle = stage === 'GO!' ? '#06d6a0' : '#ffd23f';
  ctx.fillText(stage, view.w / 2, 300);
  ctx.restore();
}

export function drawTitle(ctx, game, view) {
  ctx.save();
  const grad = ctx.createLinearGradient(0, 0, 620, 0);
  grad.addColorStop(0, 'rgba(6,39,51,.93)');
  grad.addColorStop(0.78, 'rgba(6,39,51,.82)');
  grad.addColorStop(1, 'rgba(6,39,51,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 660, view.h);
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';

  ctx.fillStyle = '#57d8d2';
  ctx.font = '900 21px "Trebuchet MS", sans-serif';
  ctx.fillText('★  CORAL COVE CIRCUIT  •  3 LAPS  •  8 RACERS', 58, 92);
  ctx.fillStyle = '#fff7ea';
  ctx.font = '900 86px "Trebuchet MS", sans-serif';
  ctx.fillText('TIDEPOOL', 54, 162);
  ctx.fillStyle = '#ffd23f';
  ctx.fillText('TURBO GP', 54, 248);
  ctx.fillStyle = '#ff5a4e';
  roundRect(ctx, 58, 296, 392, 10, 5); ctx.fill();

  ctx.fillStyle = '#e8f6f7';
  ctx.font = '600 20px "Trebuchet MS", sans-serif';
  const lines = [
    'Eight karts, one lagoon, zero mercy.',
    'Grab item boxes, drift the hairpins for a',
    'mini-turbo, and gamble on the sandbar',
    'shortcut — first across the line wins.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, 58, 342 + i * 30));

  ctx.font = '800 17px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#bfe9ec';
  ctx.fillText('WASD / ARROWS  drive      SHIFT  drift', 58, 492);
  // (button sits below the controls line)

  const b = START_BUTTON;
  const pulse = 1 + Math.sin(game.time * 4) * 0.015;
  ctx.save();
  ctx.translate(b.x + b.w / 2, b.y + b.h / 2);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = '#ff5a4e';
  roundRect(ctx, -b.w / 2, -b.h / 2, b.w, b.h, 16); ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = '#fff7ea'; ctx.stroke();
  ctx.fillStyle = '#fff7ea';
  ctx.font = '900 30px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🏁  START RACE', 0, 2);
  ctx.restore();

  ctx.textAlign = 'left';
  ctx.font = '700 15px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#bfe9ec';
  ctx.fillText('SPACE item  •  P pause  •  M mute  •  or hold the mouse to drive', 58, 618);
  ctx.restore();
}

export function drawFinish(ctx, game, view) {
  const player = game.karts[0];
  const win = player.place === 1;
  ctx.save();
  ctx.fillStyle = 'rgba(6,39,51,.62)';
  ctx.fillRect(0, 0, view.w, view.h);
  panel(ctx, view.w / 2 - 330, 56, 660, 520, 'rgba(7,48,60,.94)');
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '900 64px "Trebuchet MS", sans-serif';
  ctx.fillStyle = win ? '#ffd23f' : '#ff8fab';
  ctx.fillText(win ? '🏆 YOU WIN!' : `${ordinal(player.place)} PLACE`, view.w / 2, 122);
  ctx.font = '700 20px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#e8f6f7';
  ctx.fillText(
    win ? 'First across the line at Coral Cove — champion of the tidepool!'
        : `${game.order[0].name} takes the trophy. The lagoon demands a rematch.`,
    view.w / 2, 168);
  ctx.font = '800 17px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#bfe9ec';
  ctx.fillText(`Your time ${formatTime(player.finishTime)}   •   best lap ${formatTime(player.bestLap)}`, view.w / 2, 202);

  game.order.forEach((kart, i) => {
    const y = 248 + i * 40;
    if (kart.isPlayer) {
      ctx.fillStyle = win ? 'rgba(255,210,63,.9)' : 'rgba(255,90,78,.9)';
      roundRect(ctx, view.w / 2 - 290, y - 17, 580, 34, 10); ctx.fill();
    }
    ctx.fillStyle = kart.body;
    ctx.beginPath(); ctx.arc(view.w / 2 - 252, y, 11, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = '#fff7ea'; ctx.stroke();
    ctx.textAlign = 'left';
    ctx.fillStyle = kart.isPlayer ? '#07303c' : '#fff7ea';
    ctx.font = '900 21px "Trebuchet MS", sans-serif';
    ctx.fillText(`${ordinal(i + 1)}`, view.w / 2 - 228, y);
    ctx.fillText(kart.name, view.w / 2 - 150, y);
    ctx.textAlign = 'right';
    ctx.font = '700 18px "Trebuchet MS", sans-serif';
    ctx.fillText(kart.finishTime ? formatTime(kart.finishTime) : `lap ${Math.min(kart.lap, TOTAL_LAPS)}`, view.w / 2 + 262, y);
    ctx.textAlign = 'center';
  });

  const b = AGAIN_BUTTON;
  ctx.fillStyle = '#ff5a4e';
  roundRect(ctx, b.x, b.y, b.w, b.h, 16); ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = '#fff7ea'; ctx.stroke();
  ctx.fillStyle = '#fff7ea';
  ctx.font = '900 26px "Trebuchet MS", sans-serif';
  ctx.fillText('↻  RACE AGAIN', b.x + b.w / 2, b.y + b.h / 2 + 1);
  ctx.restore();
}

export function drawConfetti(ctx, pieces, view) {
  ctx.save();
  for (const p of pieces) {
    ctx.save();
    ctx.translate(p.x % view.w, p.y % view.h);
    ctx.rotate(p.rot);
    ctx.fillStyle = p.color;
    ctx.fillRect(-6, -3, 12, 6);
    ctx.restore();
  }
  ctx.restore();
}
