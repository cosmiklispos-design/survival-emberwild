// Crafting: what gathering is for. A campfire costs wood and stone, burns all
// night and its light drives wolves back; a shelter costs wood and is a safe,
// healing place to stand. Both are placed beside the player.
import { CAMPFIRE_COST, SHELTER_COST } from './config.js';

export function canAfford(inv, cost) {
  return inv.wood >= (cost.wood || 0) && inv.stone >= (cost.stone || 0);
}

export function buildCampfire(state, announce) {
  const p = state.player;
  if (!canAfford(p.inv, CAMPFIRE_COST)) {
    announce(`Campfire needs ${CAMPFIRE_COST.wood} wood + ${CAMPFIRE_COST.stone} stone.`);
    return false;
  }
  p.inv.wood -= CAMPFIRE_COST.wood;
  p.inv.stone -= CAMPFIRE_COST.stone;
  state.structures.push({ kind: 'campfire', x: p.x + 70 * p.facing, y: p.y + 40, lit: true });
  state.stats.built += 1;
  p.haul.built += 1;
  announce('Campfire built! Its light keeps wolves away.');
  return true;
}

export function buildShelter(state, announce) {
  const p = state.player;
  if (!canAfford(p.inv, SHELTER_COST)) {
    announce(`Shelter needs ${SHELTER_COST.wood} wood.`);
    return false;
  }
  p.inv.wood -= SHELTER_COST.wood;
  state.structures.push({ kind: 'shelter', x: p.x - 80 * p.facing, y: p.y + 60, lit: false });
  state.stats.built += 1;
  p.haul.built += 1;
  announce('Shelter built! Stand near it to heal and stay safe.');
  return true;
}

export function craftHint(state) {
  const p = state.player;
  const hints = [];
  if (canAfford(p.inv, CAMPFIRE_COST)) hints.push('Press 2 — build CAMPFIRE');
  if (canAfford(p.inv, SHELTER_COST)) hints.push('Press 3 — build SHELTER');
  if (hints.length === 0) {
    if (p.inv.wood < CAMPFIRE_COST.wood) hints.push(`Need ${CAMPFIRE_COST.wood - p.inv.wood} more wood for a campfire`);
    else hints.push(`Need ${CAMPFIRE_COST.stone - p.inv.stone} more stone for a campfire`);
  }
  return hints;
}
