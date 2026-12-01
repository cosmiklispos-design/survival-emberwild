// The survivor: walking, hunger, health, eating. Hunger drains all day; at
// zero the body starves. A lit campfire or a shelter slowly mends wounds.
import {
  BERRY_FOOD, BERRY_HEAL, CAMPFIRE_LIGHT, FIRE_HEAL, HUNGER_DRAIN,
  PLAYER_RADIUS, PLAYER_SPEED, SHELTER_HEAL, STARVE_DAMAGE, WORLD_H, WORLD_W,
} from './config.js';
import { nearestCampfire, nearShelter } from './world.js';

export function movePlayer(state, dir, dt) {
  const p = state.player;
  p.moving = dir.x !== 0 || dir.y !== 0;
  if (p.moving) {
    p.x = Math.max(PLAYER_RADIUS + 8, Math.min(WORLD_W - PLAYER_RADIUS - 8, p.x + dir.x * PLAYER_SPEED * dt));
    p.y = Math.max(PLAYER_RADIUS + 8, Math.min(WORLD_H - PLAYER_RADIUS - 8, p.y + dir.y * PLAYER_SPEED * dt));
    if (dir.x !== 0) p.facing = dir.x > 0 ? 1 : -1;
  }
}

export function eatBerry(state, announce) {
  const p = state.player;
  if (p.inv.berry <= 0) {
    announce('No berries — gather red bushes first.');
    return false;
  }
  p.inv.berry -= 1;
  p.hunger = Math.min(100, p.hunger + BERRY_FOOD);
  p.hp = Math.min(100, p.hp + BERRY_HEAL);
  state.stats.eaten += 1;
  announce(`Ate a berry. Hunger ${Math.round(p.hunger)}.`);
  return true;
}

export function stepNeeds(state, dt, announce) {
  const p = state.player;
  p.hunger = Math.max(0, p.hunger - HUNGER_DRAIN * dt);
  if (p.hunger <= 0) {
    p.hp -= STARVE_DAMAGE * dt;
    if (Math.random() < dt * 0.5) announce('Starving! Eat berries!');
  }
  const fire = nearestCampfire(state, p.x, p.y);
  if (fire && fire.dist < CAMPFIRE_LIGHT * 0.7) p.hp = Math.min(100, p.hp + FIRE_HEAL * dt);
  if (nearShelter(state, p.x, p.y)) p.hp = Math.min(100, p.hp + SHELTER_HEAL * dt);
  if (p.hp <= 0) {
    p.hp = 0;
    state.over = true;
    state.overReason = p.hunger <= 0 ? 'starved in the wilds' : 'taken by the wolves';
  }
}
