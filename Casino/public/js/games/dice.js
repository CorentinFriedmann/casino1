'use strict';
window.initDice = function() {
  const root = document.getElementById('dc-root');
  let over = true, target = 50, history = [];
  root.innerHTML=`
<style>
#dc-wrap{display:grid;grid-template-columns:240px 1fr;gap:16px;align-items:start;max-width:800px}
#dc-panel{background:rgba(10,10,31,.8);border:1px solid rgba(52,152,219,.15);border-radius:14px;padding:14px}
#dc-panel h3{font-family:'Rajdhani',sans-serif;font-size:15px;font-weight:700;color:#3498db;letter-spacing:2px;margin-bottom:12px}
.dc-field{margin-bottom:10px}
.dc-label{font-size:10px;color:#56789a;text-transform:uppercase;letter-spacing:1px;margin-bottom:4px}
.dc-br{display:flex;gap:5px;align-items:center}
.dc-br input{flex:1;padding:8px;background:rgba(255,255,255,.06);border:1px solid rgba(52,152,219,.2);border-radius:7px;color:#f0ede4;font-size:13px;text-align:center;outline:none}
.dc-sm{padding:8px 9px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);border-radius:7px;color:#8fa8bc;font-size:11px;cursor:pointer;transition:all .15s}
.dc-sm:hover{border-color:#3498db;color:#3498db}
.dc-dir{display:flex;gap:5px;margin-bottom:10px}
.dc-db{flex:1;padding:8px;border:1px solid rgba(255,255,255,.1);border-radius:7px;background:rgba(255,255,255,.04);color:#8fa8bc;font-size:11px;font-weight:600;cursor:pointer;text-align:center;transition:all .15s}
.dc-db.sel{background:rgba(52,152,219,.15);border-color:#3498db;color:#3498db}
.dc-info{display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;margin-bottom:10px}
.dc-ib{background:rgba(0,0,0,.3);border-radius:8px;padding:8px;text-align:center}
.dc-ib .dl{font-size:9px;color:#56789a;text-transform:uppercase;margin-bottom:2px}
.dc-ib .dv{font-family:'Rajdhani',sans-serif;font-size:18px;font-weight:700;color:#3498db}
.btn-dc{width:100%;padding:12px;background:linear-gradient(135deg,#1a5276,#2980b9);border:none;border-radius:8px;font-family:'Rajdhani',sans-serif;font-size:15px;font-weight:700;color:#fff;cursor:pointer;letter-spacing:1px;transition:all .15s}
.btn-dc:hover:not(:disabled){filter:brightness(1.1)}
.btn-dc:disabled{opacity:.3;cursor:not-allowed}
#dc-result{margin-top:8px;min-height:32px;text-align:center}
#dc-right{background:#0a0a1f;border:1px solid rgba(52,152,219,.1);border-radius:14px;padding:20px}
#dc-roll-big{font-family:'Rajdhani',sans-serif;font-size:80px;font-weight:700;text-align:center;padding:10px 0;transition:color .3s}
#dc-bar-wrap{margin:8px 0}
#dc-bar-bg{height:10px;background:rgba(255,255,255,.08);border-radius:5px;position:relative;overflow:hidden}
#dc-bar-fill{height:100%;border-radius:5px;background:#3498db;transition:width .3s}
.dc-bar-labels{display:flex;justify-content:space-between;font-size:10px;color:#56789a;margin-top:3px}
#dc-target-label{text-align:center;font-size:12px;color:#8fa8bc;margin-bottom:10px}
#dc-hist{display:flex;flex-wrap:wrap;gap:4px;margin-top:12px}
.dc-hb{padding:3px 7px;border-radius:4px;font-size:11px;font-weight:600}
</style>
<div id="dc-wrap">
  <div id="dc-panel">
    <h3>🎲 DICE</h3>
    <div class="dc-field">
      <div class="dc-label">Mise</div>
      <div class="dc-br">
        <input type="number" id="dc-bet" value="10" min="1">
        <button class="dc-sm" onclick="dcH()">½</button>
        <button class="dc-sm" onclick="dcD()">×2</button>
      </div>
    </div>
    <div class="dc-field">
      <div class="dc-label">Cible (2–98)</div>
      <input type="range" id="dc-range" min="2" max="98" value="50" style="width:100%;margin-top:4px" oninput="dcUpdate()">
      <div style="display:flex;justify-content:space-between;font-size:10px;color:#56789a;margin-top:2px"><span>2</span><span id="dc-tv">50</span><span>98</span></div>
    </div>
    <div class="dc-dir">
      <div class="dc-db sel" id="dc-over-b" onclick="dcDir('over')">Over ↑</div>
      <div class="dc-db"     id="dc-under-b" onclick="dcDir('under')">Under ↓</div>
    </div>
    <div class="dc-info">
      <div class="dc-ib"><div class="dl">Chance</div><div class="dv" id="dc-ch">50%</div></div>
      <div class="dc-ib"><div class="dl">Mult.</div><div class="dv" id="dc-mt">×1.98</div></div>
      <div class="dc-ib"><div class="dl">Gain</div><div class="dv" id="dc-py">—</div></div>
    </div>
    <button class="btn-dc" id="dc-roll" onclick="dcRoll()">🎲 LANCER</button>
    <div id="dc-result"></div>
  </div>
  <div id="dc-right">
    <div id="dc-roll-big">—</div>
    <div id="dc-bar-wrap">
      <div id="dc-bar-bg"><div id="dc-bar-fill" style="width:50%"></div></div>
      <div class="dc-bar-labels"><span>0</span><span id="dc-tlabel">Cible: 50 (over)</span><span>100</span></div>
    </div>
    <div id="dc-target-label"></div>
    <div id="dc-hist"></div>
  </div>
</div>`;

  window.dcH=()=>{const i=document.getElementById('dc-bet');i.value=Math.max(1,Math.floor(i.value/2));dcUpdate();};
  window.dcD=()=>{const i=document.getElementById('dc-bet');i.value=Math.min(i.value*2,App.user?.balance||9999);dcUpdate();};
  window.dcDir=d=>{over=d==='over';document.getElementById('dc-over-b').classList.toggle('sel',over);document.getElementById('dc-under-b').classList.toggle('sel',!over);dcUpdate();};
  window.dcUpdate=()=>{
    target=parseInt(document.getElementById('dc-range').value);
    document.getElementById('dc-tv').textContent=target;
    const wc=over?(100-target)/100:(target-1)/100;
    const mult=0.99/wc;const bet=parseFloat(document.getElementById('dc-bet').value)||0;
    document.getElementById('dc-ch').textContent=(wc*100).toFixed(1)+'%';
    document.getElementById('dc-mt').textContent='×'+mult.toFixed(2);
    document.getElementById('dc-py').textContent=bet?(bet*mult).toFixed(0)+'€':'—';
    document.getElementById('dc-bar-fill').style.width=(over?100-target:target-1)+'%';
    document.getElementById('dc-tlabel').textContent='Cible: '+target+' ('+(over?'over':'under')+')';
  };
  window.dcRoll=async()=>{
    const bet=parseInt(document.getElementById('dc-bet').value);if(!bet||bet<1)return;
    const btn=document.getElementById('dc-roll');btn.disabled=true;
    const disp=document.getElementById('dc-roll-big');disp.style.color='#f0ede4';
    SFX.diceRoll();
    let anim=setInterval(()=>{disp.textContent=(Math.random()*100).toFixed(2);},45);
    try{
      const d=await api('POST','/api/games/dice',{bet,target,over});
      await new Promise(r=>setTimeout(r,400));clearInterval(anim);
      disp.textContent=d.roll.toFixed(2);
      disp.style.color=d.win?'#27ae60':'#e74c3c';
      const profit=d.profit,sign=profit>=0?'+':'',cls=d.win?'win':'lose';
      document.getElementById('dc-result').innerHTML=`<div class="result-banner ${cls}">${d.roll.toFixed(2)} ${d.win?'✓ Gagné':'✗ Perdu'} ${sign}${profit}€ ×${d.mult.toFixed(2)}</div>`;
      updateBalanceDisplay(d.balance);
      if(d.win){if(d.profit>=100)Confetti.bigWin();else Confetti.win();}else SFX.lose();
      history.unshift({roll:d.roll,win:d.win});if(history.length>24)history.pop();
      document.getElementById('dc-hist').innerHTML=history.map(h=>`<div class="dc-hb" style="background:${h.win?'rgba(46,204,113,.15)':'rgba(231,76,60,.12)'};color:${h.win?'#27ae60':'#e74c3c'}">${h.roll.toFixed(2)}</div>`).join('');
      setTimeout(()=>{disp.style.color='#f0ede4';},1800);dcUpdate();
    }catch(e){clearInterval(anim);disp.textContent='—';document.getElementById('dc-result').innerHTML=`<div class="result-banner lose">${e.message}</div>`;}
    finally{btn.disabled=false;}
  };
  dcUpdate();
};
