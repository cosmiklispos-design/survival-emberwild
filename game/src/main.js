// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps, and the renderer paints what is there. Screens: title,
// play, paused, game over. ?shot=start|play|night|end stages that scene
// instead of running the loop, paints it twice and sets window.__shotReady.
import { STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, isNight } from './world.js';
import { movePlayer, eatBerry, stepNeeds } from './player.js';
import { tryGather, gatherHint } from './gather.js';
import { buildCampfire, buildShelter, craftHint } from './craft.js';
import { stepWolves } from './enemies.js';
import { ACTION_CONFIRM, ACTION_EAT, ACTION_FIRE, ACTION_GATHER, ACTION_PAUSE, ACTION_SHELTER, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';
import { ensureAudio, playBuild, playChop, playEat, playHowl, playHurt, playPickup } from './audio.js';

const MAX_FRAME = 0.25;
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : 20261130;

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, 0);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();
  let wasNight = false;
  let lastHp = 100;

  function announce(message) {
    status.textContent = message;
    world.addMessage(message);
  }

  function startGame() {
    ensureAudio();
    world.reset();
    world.state.started = true;
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Day 1 — gather wood, stone and berries before dark.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    announce(`Game over — ${world.state.overReason}.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    const click = input.takeClick();
    if (actions & ACTION_CONFIRM) ensureAudio();
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) {
      startGame();
      return;
    }
    if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
      return;
    }
    if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    if (actions & ACTION_EAT) {
      if (eatBerry(world.state, announce)) playEat();
    }
    if (actions & ACTION_FIRE) {
      if (buildCampfire(world.state, announce)) playBuild();
    }
    if (actions & ACTION_SHELTER) {
      if (buildShelter(world.state, announce)) playBuild();
    }
    if (click) {
      // Clicking a nearby resource gathers it; clicking open ground walks there.
      const state = world.state;
      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;
      const wx = click.x * scaleX;
      const wy = click.y * scaleY;
      const camX = Math.max(0, Math.min(2600 - 1280, state.player.x - 640));
      const camY = Math.max(0, Math.min(1800 - 800, state.player.y - 400));
      const worldX = wx + camX;
      const worldY = wy + camY;
      const near = state.resources.find((r) => r.amount > 0 && Math.hypot(r.x - worldX, r.y - worldY) < 70);
      if (near && Math.hypot(near.x - state.player.x, near.y - state.player.y) < 140) {
        state.player.gatherTarget = near;
        state.player.gatherProgress = Math.max(state.player.gatherProgress, 0.2);
      }
    }
    void ACTION_GATHER;
  }

  function step() {
    const state = world.state;
    if (screen === SCREEN_TITLE) {
      world.advanceClock(STEP);
      return;
    }
    const night = isNight(state);
    if (night && !wasNight) {
      announce('Night falls — wolves are coming. Stay by the fire!');
      playHowl();
    }
    wasNight = night;
    movePlayer(state, input.direction(), STEP);
    if (input.gatherHeld()) {
      const before = state.stats.gathered;
      if (tryGather(state, STEP, announce)) {
        if (state.stats.gathered > before) playPickup();
      } else if (state.player.gatherTarget) playChop();
    } else {
      state.player.gatherProgress = 0;
    }
    stepWolves(state, STEP, announce);
    stepNeeds(state, STEP, announce);
    if (state.player.hp < lastHp) playHurt();
    lastHp = state.player.hp;
    world.advanceClock(STEP);
    for (const pt of state.particles) pt.t += STEP * 1.4;
    state.particles = state.particles.filter((pt) => pt.t < 1);
    if (state.over) endGame();
    const hint = gatherHint(state);
    if (hint && state.time % 1 < STEP * 2) status.textContent = hint;
    void craftHint;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, 0);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Emberwild. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
