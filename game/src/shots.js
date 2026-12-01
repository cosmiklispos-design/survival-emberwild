// The four screenshot scenes behind ?shot=start|play|night|end. Each one sets
// the real game state — a fresh world, real resources, a real campfire, real
// wolves — then the renderer paints exactly what a player would see, so the
// frame is a true render of the game's own code, never a mock-up.
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

function giveInventory(state, wood, stone, berry) {
  state.player.inv.wood = wood;
  state.player.inv.stone = stone;
  state.player.inv.berry = berry;
  state.player.haul.wood = wood;
  state.player.haul.stone = stone;
  state.player.haul.berry = berry;
}

export function stageShot(name, world) {
  const state = world.state;
  world.reset();
  const s = world.state;
  if (name === 'play') {
    s.timeOfDay = 0.3;
    s.time = 40;
    giveInventory(s, 6, 4, 3);
    const tree = s.resources.find((r) => r.kind === 'tree' && r.amount > 0);
    if (tree) {
      s.player.x = tree.x - 95;
      s.player.y = tree.y + 16;
      s.player.gatherTarget = tree;
      s.player.gatherProgress = 0.6;
    }
    world.addMessage('Chopping wood — got wood.');
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'night') {
    s.timeOfDay = 0.8;
    s.time = 120;
    s.day = 1;
    giveInventory(s, 9, 5, 2);
    s.player.x = 1300;
    s.player.y = 900;
    s.player.hp = 78;
    s.player.hunger = 54;
    s.structures.push({ kind: 'campfire', x: 1300, y: 990, lit: true });
    s.structures.push({ kind: 'shelter', x: 1150, y: 1030, lit: false });
    s.stats.built = 2;
    s.stats.gathered = 16;
    s.player.haul.built = 2;
    s.wolves.push(
      { x: 1560, y: 830, hp: 30, speed: 150, cooldown: 0, fleeing: false, burn: 0.4 },
      { x: 1080, y: 760, hp: 30, speed: 150, cooldown: 0, fleeing: false, burn: 0 },
      { x: 1480, y: 1080, hp: 30, speed: 150, cooldown: 0, fleeing: true, burn: 1.5 },
    );
    world.addMessage('Howling in the dark — wolves!');
    world.addMessage('Campfire built! Its light keeps wolves away.');
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'end') {
    s.timeOfDay = 0.85;
    s.time = 320;
    s.day = 2;
    s.player.hp = 0;
    s.player.hunger = 8;
    s.over = true;
    s.overReason = 'taken by the wolves';
    s.player.haul.wood = 24;
    s.player.haul.stone = 11;
    s.player.haul.berry = 9;
    s.player.haul.built = 2;
    s.stats.nights = 1;
    s.stats.gathered = 44;
    s.stats.built = 2;
    s.stats.eaten = 4;
    s.structures.push({ kind: 'campfire', x: 1300, y: 990, lit: true });
    return { screen: SCREEN_OVER, best: 0 };
  }
  // start (default): a bright morning, title over the living world.
  s.timeOfDay = 0.15;
  s.time = 12;
  giveInventory(s, 0, 0, 0);
  return { screen: SCREEN_TITLE, best: 0 };
}
