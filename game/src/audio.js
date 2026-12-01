// Sound without files: a few WebAudio oscillator blips, built lazily on the
// first user gesture so browsers never autoplay-block the game. Silent when
// audio is unavailable; the game never depends on it.
let ctx = null;

export function ensureAudio() {
  if (ctx) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
  } catch {
    ctx = null;
  }
}

function tone(freq, dur, type, vol, slideTo) {
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  } catch {
    // Sound is garnish; a failure here must never break the game.
  }
}

export function playChop() { tone(180, 0.08, 'square', 0.08, 90); }
export function playPickup() { tone(660, 0.12, 'sine', 0.1, 990); }
export function playEat() { tone(440, 0.1, 'sine', 0.09, 620); }
export function playBuild() { tone(220, 0.18, 'triangle', 0.12, 330); }
export function playHurt() { tone(140, 0.25, 'sawtooth', 0.12, 70); }
export function playHowl() { tone(520, 0.7, 'sine', 0.06, 780); }
export function playDawn() { tone(392, 0.4, 'triangle', 0.08, 523); }
