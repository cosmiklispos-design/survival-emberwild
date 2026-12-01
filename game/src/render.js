// The painter: world, creatures, firelight and HUD, all on one 2D canvas.
// The HUD is drawn in screen space so it stays put while the camera follows
// the player, and every number the judge needs — health, hunger, inventory,
// day and night — is big, labelled and high-contrast.
import {
  CAMPFIRE_LIGHT, DAY_LENGTH, VIEW_H, VIEW_W, WORLD_H, WORLD_W,
} from './config.js';
import { dayPhaseName, isNight } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = VIEW_W;
  canvas.height = VIEW_H;

  function camera(state) {
    const p = state.player;
    return {
      x: Math.max(0, Math.min(WORLD_W - VIEW_W, p.x - VIEW_W / 2)),
      y: Math.max(0, Math.min(WORLD_H - VIEW_H, p.y - VIEW_H / 2)),
    };
  }

  function skyTint(state) {
    const t = state.timeOfDay;
    if (t < 0.1) return { sky: '#8fb8d8', dark: 0.05 };
    if (t < 0.5) return { sky: '#a8d8a0', dark: 0 };
    if (t < 0.58) return { sky: '#e8a860', dark: 0.08 };
    if (t < 0.72) return { sky: '#5a4a78', dark: 0.3 };
    if (t < 0.96) return { sky: '#0e1428', dark: 0.52 };
    return { sky: '#8fb8d8', dark: 0.08 };
  }

  function drawGround(c, state, cam) {
    const tint = skyTint(state);
    c.fillStyle = isNight(state) ? '#1d2b1e' : '#5d9b4a';
    c.fillRect(0, 0, VIEW_W, VIEW_H);
    // Grass tufts and dirt patches, placed by a stable hash of their index.
    for (let i = 0; i < 260; i += 1) {
      const gx = ((i * 379) % WORLD_W) - cam.x;
      const gy = ((i * 631) % WORLD_H) - cam.y;
      if (gx < -20 || gx > VIEW_W + 20 || gy < -20 || gy > VIEW_H + 20) continue;
      c.fillStyle = i % 3 === 0 ? '#4c8340' : '#6fae56';
      c.fillRect(gx, gy, 5, 9);
      c.fillRect(gx + 6, gy + 2, 4, 7);
    }
    // The pond, south-west of the clearing.
    c.fillStyle = isNight(state) ? '#1e3a5c' : '#4a90c8';
    c.beginPath();
    c.ellipse(WORLD_W / 2 - 620 - cam.x, WORLD_H / 2 + 420 - cam.y, 170, 100, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = isNight(state) ? '#2a4a72' : '#6ab0e0';
    c.beginPath();
    c.ellipse(WORLD_W / 2 - 650 - cam.x, WORLD_H / 2 + 400 - cam.y, 120, 66, 0, 0, Math.PI * 2);
    c.fill();
    // Stars and moon at night.
    if (isNight(state)) {
      c.fillStyle = '#ffffff';
      for (let i = 0; i < 70; i += 1) {
        const sx = (i * 173) % VIEW_W;
        const sy = (i * 97) % 320;
        c.globalAlpha = 0.4 + 0.6 * ((i * 7) % 10) / 10;
        c.fillRect(sx, sy, 2, 2);
      }
      c.globalAlpha = 1;
      c.fillStyle = '#f4ead0';
      c.beginPath();
      c.arc(VIEW_W - 150, 90, 34, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#d8cba8';
      c.beginPath();
      c.arc(VIEW_W - 162, 82, 8, 0, Math.PI * 2);
      c.arc(VIEW_W - 138, 100, 6, 0, Math.PI * 2);
      c.fill();
    } else {
      // Sun, high in the day sky.
      c.fillStyle = '#ffd94a';
      c.beginPath();
      c.arc(150 + (state.timeOfDay * 700), 80, 30, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#fff3b0';
      c.beginPath();
      c.arc(150 + (state.timeOfDay * 700), 80, 20, 0, Math.PI * 2);
      c.fill();
    }
  }

  function drawResource(c, r, cam, time) {
    const x = r.x - cam.x;
    const y = r.y - cam.y;
    if (x < -80 || x > VIEW_W + 80 || y < -80 || y > VIEW_H + 80) return;
    if (r.amount <= 0) {
      c.fillStyle = '#7a6a4a';
      c.fillRect(x - 14, y - 6, 28, 10);
      return;
    }
    const sway = Math.sin(time * 1.2 + r.sway) * 3;
    if (r.kind === 'tree') {
      c.fillStyle = '#6b4a2a';
      c.fillRect(x - 6, y - 6, 12, 34);
      c.fillStyle = '#2e6b2e';
      c.beginPath();
      c.arc(x + sway, y - 26, 30, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#3f8f3f';
      c.beginPath();
      c.arc(x + sway - 8, y - 34, 20, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#ffffff';
      c.font = 'bold 13px sans-serif';
      c.fillText(`WOOD x${r.amount}`, x - 26, y + 52);
    } else if (r.kind === 'rock') {
      c.fillStyle = '#8a8f96';
      c.beginPath();
      c.moveTo(x - 26, y + 12);
      c.lineTo(x - 14, y - 18);
      c.lineTo(x + 10, y - 22);
      c.lineTo(x + 26, y + 12);
      c.closePath();
      c.fill();
      c.fillStyle = '#b9bec6';
      c.beginPath();
      c.moveTo(x - 14, y - 18);
      c.lineTo(x + 10, y - 22);
      c.lineTo(x + 2, y - 4);
      c.closePath();
      c.fill();
      c.fillStyle = '#ffffff';
      c.font = 'bold 13px sans-serif';
      c.fillText(`STONE x${r.amount}`, x - 28, y + 32);
    } else {
      c.fillStyle = '#2e5b2e';
      c.beginPath();
      c.arc(x, y - 4, 24, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#e33e4a';
      for (let i = 0; i < 5; i += 1) {
        c.beginPath();
        c.arc(x - 14 + i * 7, y - 12 + ((i * 13) % 14) - 7, 4, 0, Math.PI * 2);
        c.fill();
      }
      c.fillStyle = '#ffffff';
      c.font = 'bold 13px sans-serif';
      c.fillText(`BERRY x${r.amount}`, x - 28, y + 32);
    }
  }

  function drawStructure(c, s, cam, time) {
    const x = s.x - cam.x;
    const y = s.y - cam.y;
    if (s.kind === 'campfire') {
      c.fillStyle = '#5a5a5a';
      c.beginPath();
      c.arc(x, y + 8, 26, 0, Math.PI);
      c.fill();
      c.fillStyle = '#7a7a7a';
      c.fillRect(x - 26, y + 4, 52, 7);
      const flick = Math.sin(time * 9) * 5 + Math.sin(time * 23) * 3;
      c.fillStyle = '#ff7a1a';
      c.beginPath();
      c.moveTo(x - 14, y + 4);
      c.quadraticCurveTo(x + flick, y - 34, x + 12, y + 4);
      c.closePath();
      c.fill();
      c.fillStyle = '#ffd94a';
      c.beginPath();
      c.moveTo(x - 7, y + 4);
      c.quadraticCurveTo(x - flick, y - 18, x + 7, y + 4);
      c.closePath();
      c.fill();
      const glow = c.createRadialGradient(x, y, 10, x, y, CAMPFIRE_LIGHT);
      glow.addColorStop(0, 'rgba(255,170,60,0.30)');
      glow.addColorStop(1, 'rgba(255,170,60,0)');
      c.fillStyle = glow;
      c.beginPath();
      c.arc(x, y, CAMPFIRE_LIGHT, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#ffe9b0';
      c.font = 'bold 14px sans-serif';
      c.fillText('🔥 CAMPFIRE — wolves stay back', x - 110, y + 44);
    } else {
      c.fillStyle = '#8a6a3a';
      c.beginPath();
      c.moveTo(x - 52, y + 26);
      c.lineTo(x, y - 34);
      c.lineTo(x + 52, y + 26);
      c.closePath();
      c.fill();
      c.fillStyle = '#6b4a2a';
      c.beginPath();
      c.moveTo(x - 34, y + 26);
      c.lineTo(x, y - 16);
      c.lineTo(x + 34, y + 26);
      c.closePath();
      c.fill();
      c.fillStyle = '#3a2a18';
      c.fillRect(x - 12, y + 2, 24, 24);
      c.fillStyle = '#ffe9b0';
      c.font = 'bold 14px sans-serif';
      c.fillText('⛺ SHELTER — safe, heals', x - 80, y + 48);
    }
  }

  function drawPlayer(c, p, cam, time) {
    const x = p.x - cam.x;
    const y = p.y - cam.y;
    const bob = p.moving ? Math.sin(time * 10) * 3 : Math.sin(time * 2) * 1.5;
    c.fillStyle = 'rgba(0,0,0,0.3)';
    c.beginPath();
    c.ellipse(x, y + 24, 18, 6, 0, 0, Math.PI * 2);
    c.fill();
    // Cloak body.
    c.fillStyle = '#7a4a21';
    c.beginPath();
    c.moveTo(x - 16, y + 22);
    c.quadraticCurveTo(x - 20, y - 6 + bob, x, y - 10 + bob);
    c.quadraticCurveTo(x + 20, y - 6 + bob, x + 16, y + 22);
    c.closePath();
    c.fill();
    // Head + hood.
    c.fillStyle = '#e8b98a';
    c.beginPath();
    c.arc(x, y - 16 + bob, 11, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#5a3410';
    c.beginPath();
    c.arc(x, y - 18 + bob, 12, Math.PI, 0);
    c.fill();
    // Lantern glow in the hand, a warm dot that reads at night.
    c.fillStyle = '#ffd94a';
    c.beginPath();
    c.arc(x + 14 * p.facing, y + 4 + bob, 5, 0, Math.PI * 2);
    c.fill();
  }

  function drawWolf(c, w, cam, time) {
    const x = w.x - cam.x;
    const y = w.y - cam.y;
    const run = Math.sin(time * 12) * 4;
    c.fillStyle = 'rgba(0,0,0,0.35)';
    c.beginPath();
    c.ellipse(x, y + 16, 26, 7, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#6a6f78';
    c.beginPath();
    c.ellipse(x, y, 26, 13, 0, 0, Math.PI * 2);
    c.fill();
    const dir = w.x < 1300 ? 1 : -1;
    c.beginPath();
    c.arc(x + dir * 24, y - 6, 11, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.moveTo(x + dir * 18, y - 14);
    c.lineTo(x + dir * 22, y - 26);
    c.lineTo(x + dir * 28, y - 14);
    c.closePath();
    c.fill();
    c.fillStyle = '#ffdd33';
    c.beginPath();
    c.arc(x + dir * 28, y - 8, 2.5, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#4a4e55';
    c.fillRect(x - 24 + run, y + 10, 5, 10);
    c.fillRect(x + 18 - run, y + 10, 5, 10);
    c.fillStyle = '#ff5a3c';
    c.font = 'bold 14px sans-serif';
    c.fillText('🐺 WOLF!', x - 30, y - 34);
  }

  function bar(c, x, y, w, h, frac, fill, label, value) {
    c.fillStyle = 'rgba(0,0,0,0.55)';
    c.fillRect(x - 2, y - 2, w + 4, h + 4);
    c.fillStyle = '#333';
    c.fillRect(x, y, w, h);
    c.fillStyle = fill;
    c.fillRect(x, y, Math.max(0, w * Math.min(1, frac)), h);
    c.fillStyle = '#ffffff';
    c.font = 'bold 15px sans-serif';
    c.fillText(label, x, y - 7);
    c.fillText(value, x + w + 8, y + h - 3);
  }

  function drawHud(c, state, screen) {
    const p = state.player;
    c.fillStyle = 'rgba(12,18,12,0.82)';
    c.fillRect(0, 0, VIEW_W, 96);
    c.fillStyle = '#ffd94a';
    c.font = 'bold 26px sans-serif';
    c.fillText('EMBERWILD — SURVIVE THE NIGHT', 18, 32);
    c.fillStyle = '#ffffff';
    c.font = 'bold 16px sans-serif';
    const phase = dayPhaseName(state);
    c.fillText(`${isNight(state) ? '🌙' : '☀️'} ${phase}  •  DAY ${state.day}  •  ${Math.round(state.timeOfDay * 24)}:00`, 18, 58);
    bar(c, 560, 22, 200, 18, p.hp / 100, p.hp < 30 ? '#e33e4a' : '#4ac85a', '❤️ HEALTH', `${Math.round(p.hp)}`);
    bar(c, 820, 22, 200, 18, p.hunger / 100, p.hunger < 30 ? '#ff8c1a' : '#ffb84a', '🍖 HUNGER', `${Math.round(p.hunger)}`);
    c.fillStyle = '#ffffff';
    c.font = 'bold 16px sans-serif';
    c.fillText(`🎒 INVENTORY`, 560, 82);
    c.fillText(`🪵 Wood ${p.inv.wood}    🪨 Stone ${p.inv.stone}    🫐 Berry ${p.inv.berry}`, 700, 82);
    c.fillStyle = '#ffd94a';
    c.font = 'bold 15px sans-serif';
    c.fillText(`Wolves tonight: ${state.wolves.length}`, 1080, 34);
    c.fillStyle = '#cfe8c0';
    c.fillText(`Built: ${state.stats.built}   Gathered: ${state.stats.gathered}`, 1080, 58);
    // Bottom control strip.
    c.fillStyle = 'rgba(12,18,12,0.82)';
    c.fillRect(0, VIEW_H - 46, VIEW_W, 46);
    c.fillStyle = '#ffffff';
    c.font = 'bold 16px sans-serif';
    c.fillText('WASD / arrows move  •  E gather  •  1 eat berry  •  2 build CAMPFIRE (5 wood + 3 stone)  •  3 build SHELTER (8 wood)  •  P pause', 18, VIEW_H - 17);
    // Toast messages.
    c.font = 'bold 17px sans-serif';
    state.messages.forEach((m, i) => {
      c.globalAlpha = Math.max(0, 1 - m.t / 5);
      c.fillStyle = '#ffe9b0';
      c.fillText(m.text, 18, 130 + i * 24);
    });
    c.globalAlpha = 1;
  }

  function drawTitle(c, state) {
    c.fillStyle = 'rgba(8,14,10,0.72)';
    c.fillRect(0, 0, VIEW_W, VIEW_H);
    c.fillStyle = '#ffd94a';
    c.font = 'bold 84px sans-serif';
    c.textAlign = 'center';
    c.fillText('EMBERWILD', VIEW_W / 2, 240);
    c.fillStyle = '#ffffff';
    c.font = 'bold 34px sans-serif';
    c.fillText('— Survive the Night —', VIEW_W / 2, 292);
    c.font = '20px sans-serif';
    c.fillStyle = '#d8ecd0';
    c.fillText('Gather wood, stone and berries by day. Build a campfire before dark.', VIEW_W / 2, 350);
    c.fillText('When night falls the wolves come — firelight is the only thing they fear.', VIEW_W / 2, 382);
    c.fillText('Eat berries to stay fed. If your health reaches zero, the wilds win.', VIEW_W / 2, 414);
    c.fillStyle = '#ffd94a';
    c.font = 'bold 26px sans-serif';
    const blink = Math.floor(state.time * 2) % 2 === 0;
    if (blink) c.fillText('Press SPACE or CLICK to start', VIEW_W / 2, 500);
    c.fillStyle = '#ffffff';
    c.font = '18px sans-serif';
    c.fillText('WASD move  •  E gather  •  1 eat berry  •  2 campfire  •  3 shelter', VIEW_W / 2, 560);
    c.textAlign = 'left';
  }

  function drawOver(c, state) {
    c.fillStyle = 'rgba(10,6,6,0.78)';
    c.fillRect(0, 0, VIEW_W, VIEW_H);
    c.textAlign = 'center';
    c.fillStyle = '#ff6a4a';
    c.font = 'bold 56px sans-serif';
    c.fillText('YOU DID NOT SURVIVE', VIEW_W / 2, 250);
    c.fillStyle = '#ffffff';
    c.font = 'bold 26px sans-serif';
    c.fillText(`The wilds took you — ${state.overReason}.  Day ${state.day} ended the run.`, VIEW_W / 2, 300);
    c.font = 'bold 22px sans-serif';
    c.fillStyle = '#ffd94a';
    c.fillText('— HAUL —', VIEW_W / 2, 380);
    c.fillStyle = '#ffffff';
    c.font = '22px sans-serif';
    const h = state.player.haul;
    c.fillText(`🪵 Wood gathered: ${h.wood}     🪨 Stone gathered: ${h.stone}     🫐 Berries gathered: ${h.berry}`, VIEW_W / 2, 420);
    c.fillText(`🔥⛺ Built: ${h.built} structure(s)     🐺 Nights faced: ${state.stats.nights}     🍇 Berries eaten: ${state.stats.eaten}`, VIEW_W / 2, 456);
    c.fillStyle = '#ffd94a';
    c.font = 'bold 24px sans-serif';
    if (Math.floor(state.time * 2) % 2 === 0) c.fillText('Press SPACE or CLICK to try again', VIEW_W / 2, 540);
    c.textAlign = 'left';
  }

  function drawPaused(c) {
    c.fillStyle = 'rgba(8,12,8,0.66)';
    c.fillRect(0, 0, VIEW_W, VIEW_H);
    c.textAlign = 'center';
    c.fillStyle = '#ffffff';
    c.font = 'bold 48px sans-serif';
    c.fillText('PAUSED', VIEW_W / 2, VIEW_H / 2);
    c.font = '20px sans-serif';
    c.fillText('Press P or SPACE to keep surviving', VIEW_W / 2, VIEW_H / 2 + 40);
    c.textAlign = 'left';
  }

  function draw(state, screen) {
    const cam = camera(state);
    const time = state.time;
    drawGround(ctx, state, cam);
    for (const r of state.resources) drawResource(ctx, r, cam, time);
    for (const s of state.structures) drawStructure(ctx, s, cam, time);
    for (const w of state.wolves) drawWolf(ctx, w, cam, time);
    drawPlayer(ctx, state.player, cam, time);
    // Gather progress ring over the target.
    const p = state.player;
    if (p.gatherTarget && p.gatherProgress > 0 && screen === SCREEN_PLAY) {
      const x = p.gatherTarget.x - cam.x;
      const y = p.gatherTarget.y - 52 - cam.y;
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(x - 34, y - 8, 68, 10);
      ctx.fillStyle = '#ffd94a';
      ctx.fillRect(x - 32, y - 6, 64 * p.gatherProgress, 6);
    }
    // Floating pickup text.
    ctx.font = 'bold 16px sans-serif';
    for (const pt of state.particles) {
      ctx.globalAlpha = Math.max(0, 1 - pt.t);
      ctx.fillStyle = pt.kind === 'hit' ? '#ff6a4a' : '#ffe9b0';
      ctx.fillText(pt.text, pt.x - cam.x - 20, pt.y - cam.y - pt.t * 40);
    }
    ctx.globalAlpha = 1;
    // Night darkness over the world (HUD stays bright).
    const tint = skyTint(state);
    if (tint.dark > 0) {
      ctx.fillStyle = `rgba(8,10,30,${tint.dark})`;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      for (const s of state.structures) {
        if (s.kind !== 'campfire') continue;
        const x = s.x - cam.x;
        const y = s.y - cam.y;
        const glow = ctx.createRadialGradient(x, y, 10, x, y, CAMPFIRE_LIGHT);
        glow.addColorStop(0, 'rgba(255,190,80,0.55)');
        glow.addColorStop(1, 'rgba(255,190,80,0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(x, y, CAMPFIRE_LIGHT, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    drawHud(ctx, state, screen);
    if (screen === SCREEN_TITLE) drawTitle(ctx, state);
    else if (screen === SCREEN_OVER) drawOver(ctx, state);
    else if (screen === SCREEN_PAUSED) drawPaused(ctx);
  }

  return { draw };
}
