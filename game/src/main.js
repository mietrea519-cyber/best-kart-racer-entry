// Tidepool Turbo GP — race director. Owns the game state machine
// (title grid, countdown, racing, pause, results), steps every kart,
// turns item events into banners and sounds, and moves the camera.

import { buildTrack, makeDecor, makeItemBoxes, makeBoostPads, pointAt, SAMPLES, TOTAL_LAPS } from './track.js';
import { makeKarts, driveKart, kartCollisions, rankKarts } from './karts.js';
import { aiControl } from './ai.js';
import { updateItemBoxes, updateHazards, updateBoostPads, useItem, ITEMS } from './items.js';
import { drawWorld } from './render.js';
import { drawHud, drawTitle, drawCountdown, drawFinish, drawConfetti, START_BUTTON, AGAIN_BUTTON } from './hud.js';
import { Input } from './input.js';
import { KartAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const view = { w: canvas.width, h: canvas.height };
const audio = new KartAudio();

const game = {
  track: buildTrack(),
  state: 'title', // title | countdown | race | paused | finish
  time: 0, raceTime: 0, countdown: 0, banner: null,
  karts: [], boxes: [], pads: [], hazards: [], order: [], confetti: [],
  cam: { x: 0, y: 0 }, showcase: false,
};
game.decor = makeDecor(game.track);

function resetRace() {
  game.karts = makeKarts(game.track);
  game.boxes = makeItemBoxes(game.track);
  game.pads = makeBoostPads(game.track);
  game.hazards = [];
  game.order = rankKarts(game.karts);
  game.raceTime = 0;
  game.banner = null;
  game.confetti = [];
  const p = game.karts[0];
  game.cam.x = p.x - 345;
  game.cam.y = p.y;
}
resetRace();

function banner(text, color = '#ffd23f', seconds = 2.2) {
  game.banner = { text, color, timer: seconds };
}

function startRace() {
  audio.unlock();
  resetRace();
  game.state = 'countdown';
  game.countdown = 3.4;
  game.countStage = 4;
}

function finishRace() {
  game.state = 'finish';
  game.order = rankKarts(game.karts);
  const player = game.karts[0];
  audio.fanfare(player.place === 1);
  if (player.place === 1) {
    const colors = ['#ff5a4e', '#ffd23f', '#2ec4b6', '#4361ee', '#ef476f', '#ffffff'];
    game.confetti = Array.from({ length: 170 }, (_, i) => ({
      x: Math.random() * view.w, y: Math.random() * view.h - view.h,
      vy: 90 + Math.random() * 160, vx: (Math.random() - 0.5) * 60,
      rot: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 7,
      color: colors[i % colors.length],
    }));
  }
}

const input = new Input(canvas, {
  onItem() {
    audio.unlock();
    if (game.state === 'race') {
      const events = [];
      if (useItem(game.karts[0], game.karts, game.hazards, events)) handleEvents(events);
    }
  },
  onConfirm() {
    if (game.state === 'title' || game.state === 'finish') startRace();
  },
  onPause() {
    if (game.state === 'race') game.state = 'paused';
    else if (game.state === 'paused') game.state = 'race';
  },
  onRestart() {
    if (game.state !== 'title') startRace();
  },
  onMute() {
    audio.unlock();
    banner(audio.toggleMute() ? 'SOUND OFF' : 'SOUND ON', '#bfe9ec', 1.2);
  },
  onClick(x, y) {
    audio.unlock();
    const hit = (b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
    if (game.state === 'title' && hit(START_BUTTON)) startRace();
    else if (game.state === 'finish' && hit(AGAIN_BUTTON)) startRace();
    else if (game.state === 'race' && x > view.w / 2 - 90 && x < view.w / 2 + 90 && y < 140) {
      const events = [];
      if (useItem(game.karts[0], game.karts, game.hazards, events)) handleEvents(events);
    }
  },
});

function handleEvents(events) {
  for (const e of events) {
    if (e.type === 'pickup') audio.pickup();
    else if (e.type === 'itemReady') { audio.itemReady(); banner(ITEMS[e.item].label + '!', '#7fe7dc', 1.4); }
    else if (e.type === 'useItem' && e.byPlayer) {
      if (e.item === 'turbo') audio.boost();
      else if (e.item === 'gull') banner('GULL AWAY!', '#ffffff', 1.3);
    } else if (e.type === 'pad') { audio.pad(); }
    else if (e.type === 'spin' && e.kart.isPlayer) { audio.spin(); banner('SPUN OUT!', '#ff8fab', 1.6); }
    else if (e.type === 'spin' && e.source === 'gull') banner(`${e.kart.name} GOT GULLED!`, '#ffffff', 1.5);
    else if (e.type === 'shieldPop' && e.kart.isPlayer) { audio.shieldPop(); banner('BUBBLE SAVED YOU!', '#7fe7dc', 1.5); }
  }
}

function stepRace(dt) {
  game.raceTime += dt;
  const events = [];
  const player = game.karts[0];
  const lapBefore = player.lap;
  const placeBefore = player.place;

  driveKart(player, input.control(player.angle), dt, game.track, game.raceTime);
  for (const kart of game.karts.slice(1)) {
    const control = aiControl(kart, game.track, game.hazards, dt, events, game.karts, player.progress);
    driveKart(kart, control, dt, game.track, game.raceTime);
  }
  kartCollisions(game.karts);
  updateItemBoxes(game.boxes, game.karts, dt, events);
  updateHazards(game.hazards, game.karts, dt, events);
  updateBoostPads(game.pads, game.karts, dt, events);
  handleEvents(events);
  game.order = rankKarts(game.karts);

  if (player.lap > lapBefore && player.lap <= TOTAL_LAPS) {
    audio.lap();
    banner(player.lap === TOTAL_LAPS ? 'FINAL LAP!' : `LAP ${player.lap}`, '#ffd23f', 2);
  }
  if (player.place === 1 && placeBefore > 1 && game.raceTime > 4) banner('YOU LEAD!', '#06d6a0', 1.5);

  for (const kart of game.karts) {
    if (!kart.finished && kart.progress >= TOTAL_LAPS * SAMPLES) {
      kart.finished = true;
      kart.finishTime = game.raceTime;
      if (kart.isPlayer) { finishRace(); return; }
      banner(`${kart.name} FINISHED!`, '#ff8fab', 2);
    }
  }
}

function step(dt) {
  game.time += dt;
  if (game.banner) game.banner.timer -= dt;
  const player = game.karts[0];

  if (game.state === 'countdown') {
    game.countdown -= dt;
    const stage = Math.ceil(game.countdown);
    if (stage !== game.countStage && stage >= 0) {
      game.countStage = stage;
      audio.count(stage === 0);
    }
    if (game.countdown <= -0.55) {
      game.state = 'race';
      banner('GO GO GO!', '#06d6a0', 1.2);
    }
  } else if (game.state === 'race') {
    stepRace(dt);
  } else if (game.state === 'finish') {
    for (const p of game.confetti) {
      p.y += p.vy * dt; p.x += p.vx * dt; p.rot += p.vr * dt;
      if (p.y > view.h + 20) { p.y = -20; p.x = Math.random() * view.w; }
    }
  }

  // Camera: framed on the grid for the title, then chasing the player
  // with a look-ahead along their heading and a touch of boost zoom-out.
  let tx, ty;
  if (game.state === 'title') {
    tx = player.x - 345; ty = player.y - 10;
  } else {
    tx = player.x + Math.cos(player.angle) * 95;
    ty = player.y + Math.sin(player.angle) * 95;
  }
  const ease = 1 - Math.exp(-4.2 * dt);
  game.cam.x += (tx - game.cam.x) * ease;
  game.cam.y += (ty - game.cam.y) * ease;

  audio.engine(
    Math.min(1, (player.speed || 0) / 560),
    player.boost > 0,
    game.state === 'race' || game.state === 'countdown');
}

function draw() {
  ctx.clearRect(0, 0, view.w, view.h);
  drawWorld(ctx, game, game.cam, view);
  if (game.state === 'title') {
    drawTitle(ctx, game, view);
  } else {
    if (game.state !== 'finish') drawHud(ctx, game, view);
    if (game.state === 'countdown') drawCountdown(ctx, game, view);
    if (game.state === 'paused') {
      ctx.fillStyle = 'rgba(6,39,51,.55)';
      ctx.fillRect(0, 0, view.w, view.h);
      ctx.fillStyle = '#fff7ea';
      ctx.font = '900 64px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('PAUSED', view.w / 2, view.h / 2 - 24);
      ctx.font = '700 21px "Trebuchet MS", sans-serif';
      ctx.fillText('P to resume  •  R to restart', view.w / 2, view.h / 2 + 30);
    }
    if (game.state === 'finish') {
      drawFinish(ctx, game, view);
      drawConfetti(ctx, game.confetti, view);
    }
  }
}

// Showcase scenes (also handy as an attract mode): #race, #win, #loss
// pose the real game mid-action so its screenshots show true gameplay.
function setupShowcase(kind) {
  game.showcase = true;
  const place = (kart, index, lateral, progress) => {
    const spot = pointAt(game.track, index, lateral);
    kart.x = spot.x; kart.y = spot.y; kart.angle = spot.angle;
    kart.index = ((index % SAMPLES) + SAMPLES) % SAMPLES;
    kart.progress = progress;
    kart.lap = Math.min(TOTAL_LAPS, Math.floor(progress / SAMPLES) + 1);
    kart.speed = 430;
  };
  if (kind === 'race') {
    game.state = 'race';
    game.raceTime = 34.6;
    const base = SAMPLES + 196; // lap 2, sweeping the east bends
    const layout = [
      [196, -18, base], [222, 30, base + 26], [210, -44, base + 14],
      [176, 44, base - 20], [164, -30, base - 32], [150, 26, base - 46],
      [238, -8, base + 42], [136, -46, base - 60],
    ];
    game.karts.forEach((kart, i) => place(kart, layout[i][0], layout[i][1], layout[i][2]));
    const player = game.karts[0];
    player.item = 'gull';
    player.boost = 1.4;
    player.bestLap = 21.2;
    game.karts[3].shield = 6;
    game.hazards.push({ x: player.x - 120, y: player.y + 66, owner: 4, age: 2 });
    game.hazards.push({ gull: true, x: player.x + 150, y: player.y - 90, target: 6, owner: 0, age: 1 });
    game.order = rankKarts(game.karts);
    banner('LAP 2 — GULL READY!', '#ffd23f', 99);
    game.cam.x = player.x + 60;
    game.cam.y = player.y;
  } else if (kind === 'win' || kind === 'loss') {
    game.state = 'finish';
    const base = TOTAL_LAPS * SAMPLES;
    const orderIds = kind === 'win' ? [0, 1, 3, 2, 5, 4, 6, 7] : [1, 3, 2, 5, 4, 0, 6, 7];
    orderIds.forEach((id, rank) => {
      const kart = game.karts[id];
      place(kart, 30 - rank * 16, (rank % 2 ? 40 : -40), base - rank * 18);
      kart.finished = rank < (kind === 'win' ? 8 : 6);
      kart.finishTime = kart.finished ? 64.4 + rank * 1.85 : 0;
      kart.bestLap = 20.4 + rank * 0.45;
    });
    game.karts[0].finishTime = kind === 'win' ? 64.4 : 73.6;
    game.karts[0].bestLap = 20.4;
    game.order = rankKarts(game.karts);
    const p = game.karts[1];
    game.cam.x = p.x; game.cam.y = p.y;
    if (kind === 'win') {
      const colors = ['#ff5a4e', '#ffd23f', '#2ec4b6', '#4361ee', '#ef476f', '#ffffff'];
      game.confetti = Array.from({ length: 150 }, (_, i) => ({
        x: (i * 389 + 61) % view.w, y: (i * 271 + 37) % view.h,
        vy: 0, vx: 0, rot: i * 0.7, vr: 0, color: colors[i % colors.length],
      }));
    }
  }
}

const showcase = location.hash.replace('#', '');
if (['race', 'win', 'loss'].includes(showcase)) setupShowcase(showcase);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  if (!game.showcase) step(dt);
  else game.time += dt * 0.25; // gentle idle motion behind showcase scenes
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
