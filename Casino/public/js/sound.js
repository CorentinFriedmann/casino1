'use strict';
window.SFX = (() => {
  let ctx = null;
  function getCtx() {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function gain(val) { const g = getCtx().createGain(); g.gain.value = val; g.connect(getCtx().destination); return g; }

  function tone(freq, type, dur, vol = 0.3, delay = 0) {
    try {
      const c = getCtx(); const o = c.createOscillator(); const g = c.createGain();
      o.type = type; o.frequency.value = freq;
      g.gain.setValueAtTime(vol, c.currentTime + delay);
      g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + delay + dur);
      o.connect(g); g.connect(c.destination);
      o.start(c.currentTime + delay); o.stop(c.currentTime + delay + dur);
    } catch {}
  }

  function noise(dur, vol = 0.15) {
    try {
      const c = getCtx(); const buf = c.createBuffer(1, c.sampleRate * dur, c.sampleRate);
      const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const src = c.createBufferSource(); src.buffer = buf;
      const g = c.createGain(); g.gain.setValueAtTime(vol, c.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
      const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 800;
      src.connect(f); f.connect(g); g.connect(c.destination); src.start(); src.stop(c.currentTime + dur);
    } catch {}
  }

  return {
    cardDeal() { noise(0.06, 0.12); tone(900, 'sine', 0.05, 0.05); },
    cardFlip() { noise(0.04, 0.1); tone(1200, 'sine', 0.04, 0.04); },
    chipPlace() { tone(440, 'triangle', 0.08, 0.2); tone(660, 'triangle', 0.06, 0.15, 0.04); },
    buttonClick() { tone(800, 'square', 0.04, 0.08); },
    win() {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, 'sine', 0.15, 0.3, i * 0.1));
    },
    bigWin() {
      [523,659,784,1047,1319,1568].forEach((f,i) => { tone(f,'sine',0.2,0.4,i*0.08); tone(f*1.5,'triangle',0.1,0.15,i*0.08+0.05); });
    },
    lose() { tone(300, 'sawtooth', 0.3, 0.2); tone(220, 'sawtooth', 0.25, 0.15, 0.15); },
    rouletteBall() {
      for (let i = 0; i < 20; i++) {
        const t = i * 0.15; const f = 400 + i * 30;
        tone(f, 'sine', 0.05, 0.1, t);
      }
    },
    rouletteStop() { noise(0.1, 0.2); tone(600, 'sine', 0.2, 0.3); tone(400, 'sine', 0.3, 0.2, 0.1); },
    slotSpin() { for (let i = 0; i < 8; i++) tone(200 + i * 40, 'sawtooth', 0.06, 0.08, i * 0.05); },
    slotStop() { tone(880, 'square', 0.08, 0.15); tone(1100, 'square', 0.06, 0.1, 0.06); },
    jackpot() {
      const notes = [523,659,784,1047,1319,1568,2093];
      notes.forEach((f,i) => { tone(f,'sine',0.3,0.5,i*0.07); tone(f,'square',0.1,0.15,i*0.07); });
      setTimeout(() => notes.reverse().forEach((f,i) => tone(f,'sine',0.2,0.3,i*0.05)), 600);
    },
    plinkoTick() { tone(600 + Math.random()*400, 'sine', 0.04, 0.08); },
    plinkoLand(mult) {
      const f = mult >= 5 ? 1047 : mult >= 2 ? 784 : mult >= 1 ? 523 : 300;
      tone(f, 'sine', 0.2, 0.4); if (mult >= 2) tone(f * 1.5, 'triangle', 0.15, 0.25, 0.1);
    },
    diceRoll() { for (let i = 0; i < 5; i++) noise(0.05, 0.08 + Math.random() * 0.05); },
    mineReveal() { tone(440, 'sine', 0.1, 0.2); tone(554, 'sine', 0.08, 0.15, 0.05); },
    mineExplode() {
      noise(0.4, 0.4); tone(80, 'sawtooth', 0.5, 0.5); tone(60, 'sawtooth', 0.4, 0.4, 0.1);
    },
    cashout() { [523,659,784,880].forEach((f,i) => tone(f,'sine',0.12,0.3,i*0.06)); },
  };
})();
