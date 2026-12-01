// The threat: grey wolves that slip out of the treeline at night, hunt the
// player by scent, and bite. A wolf will not cross a campfire's light, and one
// that spends too long in the flames turns tail and runs. At dawn they melt
// back into the forest.
import { CAMPFIRE_LIGHT, WOLF_ATTACK_COOLDOWN, WOLF_DAMAGE, WOLF_SPEED, WORLD_H, WORLD_W } from './config.js';
import { isNight, nearestCampfire } from './world.js';

export function stepWolves(state, dt, announce) {
  const p = state.player;
  if (isNight(state)) {
    state.wolfTimer -= dt;
    const want = state.day === 1 ? 2 : Math.min(2 + state.day, 5);
    if (state.wolfTimer <= 0 && state.wolves.length < want) {
      state.wolfTimer = 6;
      const side = Math.random() < 0.5 ? -1 : 1;
      state.wolves.push({
        x: p.x + side * 700, y: p.y + (Math.random() - 0.5) * 500,
        hp: 30, speed: WOLF_SPEED + state.day * 6, cooldown: 0,
        fleeing: false, burn: 0,
      });
      announce('Howling in the dark — wolves!');
    }
  } else if (state.wolves.length > 0 && state.timeOfDay > 0.97) {
    state.wolves = [];
    state.stats.repelled += 1;
  }

  for (const w of state.wolves) {
    w.cooldown -= dt;
    const fire = nearestCampfire(state, w.x, w.y);
    const inLight = fire && fire.dist < CAMPFIRE_LIGHT;
    if (inLight) {
      w.burn += dt;
      if (w.burn > 1.2) w.fleeing = true;
    } else {
      w.burn = Math.max(0, w.burn - dt);
    }
    const dx = p.x - w.x;
    const dy = p.y - w.y;
    const dist = Math.hypot(dx, dy) || 1;
    let mx = 0;
    let my = 0;
    if (w.fleeing) {
      mx = -dx / dist;
      my = -dy / dist;
      if (dist > 800) w.gone = true;
    } else if (!inLight) {
      mx = dx / dist;
      my = dy / dist;
    } else {
      mx = -dx / dist * 0.4;
      my = -dy / dist * 0.4;
    }
    w.x = Math.max(20, Math.min(WORLD_W - 20, w.x + mx * w.speed * dt));
    w.y = Math.max(20, Math.min(WORLD_H - 20, w.y + my * w.speed * dt));
    if (dist < 46 && w.cooldown <= 0 && !w.fleeing) {
      w.cooldown = WOLF_ATTACK_COOLDOWN;
      p.hp -= WOLF_DAMAGE;
      announce(`Wolf bite! -${WOLF_DAMAGE} health. Get to the fire!`);
      state.particles.push({ x: p.x, y: p.y - 30, kind: 'hit', t: 0, text: `-${WOLF_DAMAGE} HP` });
      if (p.hp <= 0) {
        p.hp = 0;
        state.over = true;
        state.overReason = 'taken by the wolves';
      }
    }
  }
  state.wolves = state.wolves.filter((w) => !w.gone);
}
