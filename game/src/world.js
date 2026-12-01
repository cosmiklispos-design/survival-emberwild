// The world: one state object every other file reads and mutates. A fresh world
// grows a forest of trees, rocks and berry bushes around a pond, and the clock
// runs a full day-night cycle; dawn grows a few new resources back.
import {
  DAY_LENGTH, NIGHT_END, NIGHT_START, WORLD_H, WORLD_W,
} from './config.js';
import { createRandom, rangeRandom } from './random.js';

export const EVENT_OVER = 1;
export const EVENT_WOLF_HIT = 2;
export const EVENT_GATHERED = 4;

export function isNight(state) {
  return state.timeOfDay >= NIGHT_START && state.timeOfDay < NIGHT_END;
}

export function dayPhaseName(state) {
  if (state.timeOfDay < 0.12) return 'DAWN';
  if (state.timeOfDay < NIGHT_START) return 'DAY';
  if (state.timeOfDay < 0.72) return 'DUSK';
  if (state.timeOfDay < NIGHT_END) return 'NIGHT';
  return 'DAWN';
}

function spawnResources(rng, state) {
  const kinds = [];
  for (let i = 0; i < 26; i += 1) kinds.push('tree');
  for (let i = 0; i < 14; i += 1) kinds.push('rock');
  for (let i = 0; i < 16; i += 1) kinds.push('bush');
  for (const kind of kinds) {
    let x = 0;
    let y = 0;
    let ok = false;
    for (let tries = 0; tries < 12 && !ok; tries += 1) {
      x = rangeRandom(rng, 90, WORLD_W - 90);
      y = rangeRandom(rng, 90, WORLD_H - 90);
      ok = Math.hypot(x - WORLD_W / 2, y - WORLD_H / 2) > 190;
    }
    state.resources.push({
      id: state.nextId, kind, x, y,
      amount: kind === 'tree' ? 3 : kind === 'rock' ? 3 : 4,
      max: kind === 'bush' ? 4 : 3,
      sway: rng() * Math.PI * 2,
    });
    state.nextId += 1;
  }
}

export function createWorld(rng) {
  const state = {
    rng,
    time: 0,
    day: 1,
    timeOfDay: 0.1,
    player: {
      x: WORLD_W / 2, y: WORLD_H / 2 + 120,
      hp: 100, hunger: 100, facing: 1, moving: false,
      inv: { wood: 0, stone: 0, berry: 0 },
      haul: { wood: 0, stone: 0, berry: 0, built: 0 },
      gatherTarget: null, gatherProgress: 0,
    },
    resources: [],
    structures: [],
    wolves: [],
    particles: [],
    messages: [],
    stats: { gathered: 0, built: 0, nights: 0, repelled: 0, eaten: 0 },
    over: false,
    overReason: '',
    started: false,
    nextId: 1,
    wolfTimer: 0,
  };
  spawnResources(rng, state);
  return {
    state,
    reset() {
      const fresh = createWorld(createRandom(Math.floor(rng() * 4294967296)));
      Object.assign(state, fresh.state);
    },
    addMessage(text) {
      state.messages.unshift({ text, t: 0 });
      if (state.messages.length > 4) state.messages.pop();
    },
    // Advance the clock; returns EVENT_OVER when the player dies. Wolves and
    // hunger are stepped by their own modules through stepWorld below.
    advanceClock(dt) {
      state.time += dt;
      const before = state.timeOfDay;
      state.timeOfDay = (state.time % DAY_LENGTH) / DAY_LENGTH;
      if (before > state.timeOfDay) {
        state.day += 1;
        state.stats.nights += 1;
        for (const r of state.resources) r.amount = Math.min(r.max, r.amount + 1);
        this.addMessage(`Day ${state.day} dawns — the forest regrows.`);
      }
      for (const m of state.messages) m.t += dt;
      state.messages = state.messages.filter((m) => m.t < 5);
    },
  };
}

export function nearestResource(state, x, y, maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const r of state.resources) {
    if (r.amount <= 0) continue;
    const d = Math.hypot(r.x - x, r.y - y);
    if (d < bestD) {
      bestD = d;
      best = r;
    }
  }
  return best;
}

export function nearestCampfire(state, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const s of state.structures) {
    if (s.kind !== 'campfire') continue;
    const d = Math.hypot(s.x - x, s.y - y);
    if (d < bestD) {
      bestD = d;
      best = s;
    }
  }
  return best === null ? null : { structure: best, dist: bestD };
}

export function nearShelter(state, x, y) {
  return state.structures.some((s) => s.kind === 'shelter' && Math.hypot(s.x - x, s.y - y) < 170);
}
