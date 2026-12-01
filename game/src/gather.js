// Gathering: hold E (or click a resource) beside a tree, rock or berry bush
// and the harvest ticks up. Each node gives a few units, then needs a dawn to
// regrow. Wood, stone and berries are the game's three currencies.
import { GATHER_RANGE, GATHER_TIME } from './config.js';
import { nearestResource } from './world.js';

export const GATHER_YIELD = { tree: 'wood', rock: 'stone', bush: 'berry' };
export const GATHER_LABEL = { tree: 'Chopping wood', rock: 'Mining stone', bush: 'Picking berries' };

export function tryGather(state, dt, announce) {
  const p = state.player;
  const target = nearestResource(state, p.x, p.y, GATHER_RANGE);
  p.gatherTarget = target;
  if (!target) {
    p.gatherProgress = 0;
    return false;
  }
  p.gatherProgress += dt / GATHER_TIME;
  if (p.gatherProgress >= 1) {
    p.gatherProgress = 0;
    target.amount -= 1;
    const kind = GATHER_YIELD[target.kind];
    const gain = target.kind === 'bush' ? 2 : 1;
    p.inv[kind] += gain;
    p.haul[kind] += gain;
    state.stats.gathered += gain;
    state.particles.push({ x: target.x, y: target.y - 30, kind, t: 0, text: `+${gain} ${kind}` });
    announce(`${GATHER_LABEL[target.kind]} — got ${kind}.`);
    return true;
  }
  return false;
}

export function gatherHint(state) {
  const target = nearestResource(state, state.player.x, state.player.y, GATHER_RANGE);
  if (!target) return null;
  if (target.kind === 'tree') return 'Hold E — chop this pine for WOOD';
  if (target.kind === 'rock') return 'Hold E — mine this rock for STONE';
  return 'Hold E — pick BERRIES from this bush';
}
