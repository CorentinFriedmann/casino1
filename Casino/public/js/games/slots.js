'use strict';
window.initSlots = function() {
  const root = document.getElementById('sl-root');
  let spinning = false;

  root.innerHTML = `
<style>
#sl-wrap{max-width:700px;margin:0 auto}
#sl-machine{background:linear-gradient(160deg,#1a1a3a,#0a0a1f);border:2px solid #c8a84b;border-radius:20px;padding:20px;position:relative;overflow:hidden}
#sl-machine::before{content:'';position:absolute;top:0;left:0;right:0;height:3px;background:linear-gradient(90deg,transparent,#c8a84b,#f0b90b,#c8a84b,transparent)}
#sl-lights{display:flex;justify-content:space-between;margin-bottom:14px;padding:0 10px}
.sl-light{width:10px;height:10px;border-radius:50%;animation:slblink var(--d,.8s) ease-in-out infinite}
@keyframes slblink{0%,100%{opacity:1}50%{opacity:.2}}
#sl-reels-wrap{background:#050510;border:1px solid rgba(200,168,75,.2);border-radius:12px;padding:12px;display:flex;gap:8px;justify-content:center;margin-bottom:14px;position:relative}
#sl-win-line{position:absolute;top:50%;left:10px;right:10px;height:2px;background:rgba(240,185,11,.5);transform:translateY(-50%);border-radius:1px;pointer-events:none}
.sl-reel{width:90px;height:100px;background:#0a0a18;border:1px solid rgba(200,168,75,.15);border-radius:10px;overflow:hidden;position:relative;display:flex;align-items:center;justify-content:center}
.sl-reel-inner{font-size:46px;line-height:1;text-align:center;transition:transform .05s}
.sl-reel.win-reel{border-color:#f0b90b;box-shadow:0 0 16px rgba(240,185,11,.4);animation:slwin .5s ease-in-out infinite alternate}
@keyframes slwin{from{box-shadow:0 0 8px rgba(240,185,11,.3)}to{box-shadow:0 0 24px rgba(240,185,11,.7)}}
#sl-label{font-family:'Rajdhani',sans-serif;font-size:20px;font-weight:700;text-align:center;color:#f0b90b;letter-spacing:2px;min-height:28px;margin-bottom:10px}
#sl-bet-row{display:flex;gap:8px;align-items:center;justify-content:center;margin-bottom:10px;flex-wrap:wrap}
#sl-bet-row input{width:80px;padding:9px;background:rgba(255,255,255,.06);border:1px solid rgba(200,168,75,.2);border-radius:8px;color:#f0ede4;font-size:14px;text-align:center;outline:none}
#sl-bet-row input:focus{border-color:#c8a84b}
.sl-bsm{padding:9px 12px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);border-radius:8px;color:#8fa8bc;font-size:12px;cursor:pointer;transition:all .15s}
.sl-bsm:hover{border-color:#c8a84b;color:#c8a84b}
#sl-spin-btn{padding:13px 36px;background:linear-gradient(135deg,#9a7a30,#c8a84b,#e8c86a,#c8a84b);background-size:200% 200%;border:none;border-radius:10px;font-family:'Rajdhani',sans-serif;font-size:18px;font-weight:700;color:#0a0a1a;cursor:pointer;letter-spacing:2px;transition:all .2s;animation:slglow 2s ease-in-out infinite}
#sl-spin-btn:hover:not(:disabled){filter:brightness(1.1);transform:scale(1.03)}
#sl-spin-btn:disabled{opacity:.4;cursor:not-allowed;animation:none}
@keyframes slglow{0%,100%{box-shadow:0 0 10px rgba(200,168,75,.3)}50%{box-shadow:0 0 25px rgba(200,168,75,.7)}}
#sl-result{text-align:center;margin-top:10px;min-height:36px}
#sl-paytable{background:rgba(0,0,0,.3);border:1px solid rgba(255,255,255,.06);border-radius:10px;padding:12px;margin-top:14px}
.sl-pay-title{font-family:'Rajdhani',sans-serif;font-size:13px;color:#c8a84b;letter-spacing:2px;margin-bottom:8px;text-align:center}
.sl-pay-row{display:flex;justify-content:space-between;align-items:center;padding:4px 0;border-bottom:1px solid rgba(255,255,255,.04);font-size:12px}
.sl-pay-sym{font-size:16px}.sl-pay-mult{color:#f0b90b;font-weight:600;font-family:'Rajdhani',sans-serif}
</style>
<div id="sl-wrap">
  <div id="sl-machine">
    <div id="sl-lights"></div>
    <div id="sl-reels-wrap">
      <div id="sl-win-line"></div>
      <div class="sl-reel" id="sl-r0"><div class="sl-reel-inner" id="sl-ri0">🍒</div></div>
      <div class="sl-reel" id="sl-r1"><div class="sl-reel-inner" id="sl-ri1">🍋</div></div>
      <div class="sl-reel" id="sl-r2"><div class="sl-reel-inner" id="sl-ri2">🍊</div></div>
    </div>
    <div id="sl-label"></div>
    <div id="sl-bet-row">
      <span style="font-size:12px;color:#8fa8bc">Mise :</span>
      <input type="number" id="sl-bet" value="10" min="1" step="1">
      <button class="sl-bsm" onclick="slHalf()">½</button>
      <button class="sl-bsm" onclick="slDbl()">×2</button>
    </div>
    <div style="text-align:center">
      <button id="sl-spin-btn" onclick="slSpin()">🎰  SPIN  🎰</button>
    </div>
    <div id="sl-result"></div>
    <div id="sl-paytable">
      <div class="sl-pay-title">GAINS</div>
      <div class="sl-pay-row"><span class="sl-pay-sym">🃏🃏🃏</span><span>Joker Triple</span><span class="sl-pay-mult">×50</span></div>
      <div class="sl-pay-row"><span class="sl-pay-sym">7️⃣7️⃣7️⃣</span><span>Triple 7</span><span class="sl-pay-mult">×25</span></div>
      <div class="sl-pay-row"><span class="sl-pay-sym">💎💎💎</span><span>Triple Diamant</span><span class="sl-pay-mult">×15</span></div>
      <div class="sl-pay-row"><span class="sl-pay-sym">⭐⭐⭐</span><span>Triple Étoile</span><span class="sl-pay-mult">×8</span></div>
      <div class="sl-pay-row"><span class="sl-pay-sym">🍊🍊🍊</span><span>Triple Orange</span><span class="sl-pay-mult">×4</span></div>
      <div class="sl-pay-row"><span class="sl-pay-sym">🃏⚡Wild</span><span>Wild Pair/Triple</span><span class="sl-pay-mult">×1.5</span></div>
      <div class="sl-pay-row"><span class="sl-pay-sym">🍒🍒</span><span>Paire Cerise</span><span class="sl-pay-mult">×0.5</span></div>
    </div>
  </div>
</div>`;

  // Build lights
  const lights = document.getElementById('sl-lights');
  const lc = ['#e74c3c','#f0b90b','#27ae60','#3498db','#9b59b6','#e74c3c','#f0b90b','#27ae60','#3498db','#9b59b6'];
  lc.forEach((c,i) => {
    const d = document.createElement('div'); d.className = 'sl-light';
    d.style.background = c; d.style.setProperty('--d', (0.4+i*.12)+'s');
    lights.appendChild(d);
  });

  const ALL_SYMS = ['🍒','🍋','🍊','⭐','💎','7️⃣','🃏'];
  window.slHalf = () => { const i=document.getElementById('sl-bet'); i.value=Math.max(1,Math.floor(i.value/2)); };
  window.slDbl  = () => { const i=document.getElementById('sl-bet'); i.value=Math.min(i.value*2,App.user?.balance||9999); };

  window.slSpin = async () => {
    if (spinning) return;
    const bet = parseInt(document.getElementById('sl-bet').value);
    if (!bet || bet < 1) return;
    spinning = true;
    const btn = document.getElementById('sl-spin-btn');
    btn.disabled = true;
    document.getElementById('sl-label').textContent = '';
    document.getElementById('sl-result').innerHTML = '';
    [0,1,2].forEach(i => { document.getElementById('sl-r'+i).classList.remove('win-reel'); });

    // Spin animation
    SFX.slotSpin();
    const reelEls = [0,1,2].map(i => document.getElementById('sl-ri'+i));
    let f = 0;
    const spinInterval = setInterval(() => {
      reelEls.forEach(r => { r.textContent = ALL_SYMS[Math.floor(Math.random()*ALL_SYMS.length)]; });
      f++;
    }, 70);

    try {
      const data = await api('POST', '/api/games/slots', { bet });
      await new Promise(r => setTimeout(r, 700));
      clearInterval(spinInterval);

      // Stop reels one by one
      for (let i = 0; i < 3; i++) {
        await new Promise(r => setTimeout(r, 320));
        SFX.slotStop();
        reelEls[i].textContent = data.reels[i];
        // Flash next reel briefly
        if (i < 2) {
          for (let ff = 0; ff < 4; ff++) {
            reelEls[i+1].textContent = ALL_SYMS[Math.floor(Math.random()*ALL_SYMS.length)];
            await new Promise(r => setTimeout(r, 55));
          }
        }
      }

      await new Promise(r => setTimeout(r, 200));
      document.getElementById('sl-label').textContent = data.label;

      // Win glow
      if (data.mult >= 1) {
        [0,1,2].forEach(i => document.getElementById('sl-r'+i).classList.add('win-reel'));
        if (data.mult >= 15) Confetti.jackpot();
        else if (data.mult >= 4) Confetti.bigWin();
        else Confetti.win();
        setTimeout(() => [0,1,2].forEach(i => document.getElementById('sl-r'+i).classList.remove('win-reel')), 3000);
      } else {
        SFX.lose();
      }

      const profit = data.profit;
      const sign = profit >= 0 ? '+' : '';
      const cls = profit > 0 ? 'win' : 'lose';
      document.getElementById('sl-result').innerHTML = `<div class="result-banner ${cls}" style="display:inline-block;min-width:200px">${data.label} ${data.mult>0?'×'+data.mult:''} → ${sign}${profit}€</div>`;
      updateBalanceDisplay(data.balance);
    } catch(e) {
      clearInterval(spinInterval);
      document.getElementById('sl-result').innerHTML = `<div class="result-banner lose">${e.message}</div>`;
    } finally {
      spinning = false; btn.disabled = false;
    }
  };
};
