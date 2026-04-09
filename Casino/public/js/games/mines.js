'use strict';
window.initMines = function() {
  const root = document.getElementById('mn-root');
  let inGame=false,revealed=new Set(),mineCount=5,betAmt=10,currentMult=1,potentialPayout=0;
  root.innerHTML=`
<style>
#mn-wrap{display:grid;grid-template-columns:240px 1fr;gap:16px;align-items:start;max-width:900px}
#mn-panel{background:rgba(10,10,31,.8);border:1px solid rgba(0,212,170,.12);border-radius:14px;padding:14px}
#mn-panel h3{font-family:'Rajdhani',sans-serif;font-size:15px;font-weight:700;color:#00d4aa;letter-spacing:2px;margin-bottom:12px}
.mn-field{margin-bottom:10px}
.mn-label{font-size:10px;color:#56789a;text-transform:uppercase;letter-spacing:1px;margin-bottom:4px}
.mn-br{display:flex;gap:5px;align-items:center}
.mn-br input{flex:1;padding:8px;background:rgba(255,255,255,.06);border:1px solid rgba(0,212,170,.2);border-radius:7px;color:#f0ede4;font-size:13px;text-align:center;outline:none}
.mn-br input:focus{border-color:#00d4aa}
.mn-sm{padding:8px 9px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);border-radius:7px;color:#8fa8bc;font-size:11px;cursor:pointer;transition:all .15s}
.mn-sm:hover{border-color:#00d4aa;color:#00d4aa}
.mn-mult{font-family:'Rajdhani',sans-serif;font-size:32px;font-weight:700;color:#00d4aa;text-align:center;letter-spacing:3px;margin:8px 0}
.btn-mn{width:100%;padding:11px;border:none;border-radius:8px;font-family:'Rajdhani',sans-serif;font-size:14px;font-weight:700;cursor:pointer;letter-spacing:1px;transition:all .15s;margin-bottom:5px}
.btn-mn:disabled{opacity:.3;cursor:not-allowed}
.btn-play{background:linear-gradient(135deg,#0f4424,#27ae60);color:#fff}
.btn-play:hover:not(:disabled){filter:brightness(1.1)}
.btn-cash{background:linear-gradient(135deg,#7a5a00,#f0b90b);color:#000}
.btn-cash:hover:not(:disabled){filter:brightness(1.1)}
#mn-result{min-height:32px;text-align:center}
.mn-stat{display:flex;justify-content:space-between;font-size:11px;padding:3px 0;border-bottom:1px solid rgba(255,255,255,.04)}
.mn-stat:last-child{border-bottom:none}
.mn-sv{color:#00d4aa;font-weight:600}
#mn-board-wrap{background:#0a0a1f;border:1px solid rgba(0,212,170,.08);border-radius:14px;padding:16px;display:flex;flex-direction:column;align-items:center;gap:10px}
.mn-grid{display:grid;grid-template-columns:repeat(5,1fr);gap:7px;width:100%;max-width:340px}
.mn-cell{aspect-ratio:1;background:#161628;border:1px solid rgba(0,212,170,.15);border-radius:9px;cursor:pointer;font-size:0;display:flex;align-items:center;justify-content:center;transition:all .15s;position:relative;overflow:hidden}
.mn-cell::before{content:'';position:absolute;inset:0;background:rgba(255,255,255,0);transition:background .15s}
.mn-cell:hover:not(.revealed):not(.disabled)::before{background:rgba(0,212,170,.08)}
.mn-cell:hover:not(.revealed):not(.disabled){border-color:rgba(0,212,170,.5);transform:scale(1.05)}
.mn-cell.safe{background:rgba(46,204,113,.12);border-color:rgba(46,204,113,.5);font-size:26px;animation:mnpop .2s ease-out}
.mn-cell.mine-hit{background:rgba(231,76,60,.2);border-color:#e74c3c;font-size:26px;animation:mnexplode .3s ease}
.mn-cell.mine-show{background:rgba(231,76,60,.08);border-color:rgba(231,76,60,.25);font-size:22px;opacity:.7}
.mn-cell.disabled{cursor:default}
@keyframes mnpop{from{transform:scale(.7);opacity:0}to{transform:scale(1);opacity:1}}
@keyframes mnexplode{0%{transform:scale(1)}40%{transform:scale(1.3)}100%{transform:scale(1)}}
#mn-mult-display{font-family:'Rajdhani',sans-serif;font-size:24px;font-weight:700;color:#00d4aa;letter-spacing:2px}
</style>
<div id="mn-wrap">
  <div id="mn-panel">
    <h3>💣 MINES</h3>
    <div class="mn-field">
      <div class="mn-label">Mise</div>
      <div class="mn-br">
        <input type="number" id="mn-bet" value="10" min="1">
        <button class="mn-sm" onclick="mnH()">½</button>
        <button class="mn-sm" onclick="mnD()">×2</button>
      </div>
    </div>
    <div class="mn-field">
      <div class="mn-label">Mines (<span id="mn-mv">5</span>)</div>
      <input type="range" id="mn-mines" min="1" max="24" value="5" style="width:100%;margin-top:4px" oninput="mnUpdateM(this.value)">
    </div>
    <div class="mn-mult" id="mn-mult-text">×1.00</div>
    <button class="btn-mn btn-play" id="mn-start" onclick="mnStart()">JOUER</button>
    <button class="btn-mn btn-cash" id="mn-cashout" style="display:none" onclick="mnCashout()">ENCAISSER</button>
    <div id="mn-result"></div>
    <div class="mn-stat"><span>Prochain ×</span><span class="mn-sv" id="mn-next">—</span></div>
    <div class="mn-stat"><span>Cases sûres</span><span class="mn-sv" id="mn-safe">—</span></div>
    <div class="mn-stat"><span>Gain potentiel</span><span class="mn-sv" id="mn-pot">—</span></div>
  </div>
  <div id="mn-board-wrap">
    <div id="mn-mult-display">×1.00</div>
    <div class="mn-grid" id="mn-grid"></div>
  </div>
</div>`;

  window.mnH=()=>{const i=document.getElementById('mn-bet');i.value=Math.max(1,Math.floor(i.value/2));};
  window.mnD=()=>{const i=document.getElementById('mn-bet');i.value=Math.min(i.value*2,App.user?.balance||9999);};
  window.mnUpdateM=v=>{mineCount=parseInt(v);document.getElementById('mn-mv').textContent=v;};

  function buildGrid(dis=true,showMines=null){
    const g=document.getElementById('mn-grid');g.innerHTML='';
    for(let i=0;i<25;i++){
      const c=document.createElement('div');c.className='mn-cell';c.id='mnc-'+i;
      if(showMines&&showMines.includes(i)){c.classList.add('mine-show');c.textContent='💣';}
      else if(revealed.has(i)){c.classList.add('safe','revealed');c.textContent='💎';}
      else if(!dis){c.classList.add('clickable');c.onclick=()=>mnReveal(i);}
      else c.classList.add('disabled');
      g.appendChild(c);
    }
  }

  window.mnStart=async()=>{
    betAmt=parseInt(document.getElementById('mn-bet').value);
    mineCount=parseInt(document.getElementById('mn-mines').value);
    if(betAmt<1)return;
    document.getElementById('mn-start').disabled=true;
    try{
      const d=await api('POST','/api/games/mines',{action:'start',bet:betAmt,mines:mineCount});
      inGame=true;revealed=new Set();currentMult=1;
      document.getElementById('mn-mult-text').textContent='×1.00';
      document.getElementById('mn-mult-display').textContent='×1.00';
      document.getElementById('mn-start').style.display='none';
      document.getElementById('mn-cashout').style.display='block';
      document.getElementById('mn-result').innerHTML='';
      document.getElementById('mn-mines').disabled=true;
      document.getElementById('mn-bet').disabled=true;
      document.getElementById('mn-safe').textContent=25-mineCount;
      document.getElementById('mn-next').textContent=d.nextMult?'×'+d.nextMult.toFixed(2):'—';
      document.getElementById('mn-pot').textContent='—';
      buildGrid(false);
    }catch(e){
      document.getElementById('mn-result').innerHTML=`<div class="result-banner lose">${e.message}</div>`;
      document.getElementById('mn-start').disabled=false;
    }
  };

  window.mnReveal=async idx=>{
    if(!inGame||revealed.has(idx))return;
    const cell=document.getElementById('mnc-'+idx);
    cell.onclick=null;cell.classList.add('disabled');
    try{
      const d=await api('POST','/api/games/mines',{action:'reveal',cell:idx});
      if(d.hit){
        inGame=false;
        cell.classList.add('mine-hit');cell.textContent='💣';
        SFX.mineExplode();
        // Show all mines
        setTimeout(()=>{
          buildGrid(true,d.mines);
          endGame(false,-betAmt,null);
        },300);
      }else{
        revealed.add(idx);cell.classList.add('safe','revealed');cell.textContent='💎';
        SFX.mineReveal();
        currentMult=d.multiplier;potentialPayout=d.potentialPayout;
        const mt='×'+currentMult.toFixed(2);
        document.getElementById('mn-mult-text').textContent=mt;
        document.getElementById('mn-mult-display').textContent=mt;
        document.getElementById('mn-safe').textContent=25-mineCount-revealed.size;
        document.getElementById('mn-next').textContent=d.nextMult?'×'+d.nextMult.toFixed(2):'—';
        document.getElementById('mn-pot').textContent=d.potentialPayout?.toFixed(2)+'€';
        document.getElementById('mn-cashout').textContent=`ENCAISSER ×${currentMult.toFixed(2)} = ${d.potentialPayout?.toFixed(0)}€`;
      }
    }catch(e){cell.onclick=()=>mnReveal(idx);cell.classList.remove('disabled');}
  };

  window.mnCashout=async()=>{
    if(!inGame)return;
    try{
      const d=await api('POST','/api/games/mines',{action:'cashout'});
      inGame=false;
      SFX.cashout();
      if(d.profit>=100)Confetti.bigWin();else Confetti.win();
      endGame(true,d.profit,null,d);
    }catch(e){document.getElementById('mn-result').innerHTML=`<div class="result-banner lose">${e.message}</div>`;}
  };

  function endGame(won,profit,mines,data){
    buildGrid(true,mines);
    document.getElementById('mn-start').style.display='block';
    document.getElementById('mn-start').disabled=false;
    document.getElementById('mn-cashout').style.display='none';
    document.getElementById('mn-mines').disabled=false;
    document.getElementById('mn-bet').disabled=false;
    const sign=profit>=0?'+':'',cls=profit>0?'win':'lose';
    const msg=won?`Encaissé ×${data.multiplier.toFixed(2)} → +${data.profit.toFixed(2)}€`:`💥 Mine ! ${profit}€`;
    document.getElementById('mn-result').innerHTML=`<div class="result-banner ${cls}">${msg}</div>`;
    if(!won)SFX.lose();
    if(data?.balance)updateBalanceDisplay(data.balance);
    document.getElementById('mn-mult-text').textContent='×1.00';
    document.getElementById('mn-mult-display').textContent='×1.00';
    document.getElementById('mn-safe').textContent='—';
    document.getElementById('mn-next').textContent='—';
    document.getElementById('mn-pot').textContent='—';
  }
  buildGrid(true);
};
