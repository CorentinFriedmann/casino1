'use strict';
window.initPlinko = function() {
  const root = document.getElementById('pk-root');
  root.innerHTML = `
<style>
#pk-wrap{display:grid;grid-template-columns:240px 1fr;gap:16px;align-items:start;max-width:900px}
#pk-panel{background:rgba(10,10,31,.8);border:1px solid rgba(200,168,75,.15);border-radius:14px;padding:14px}
#pk-panel h3{font-family:'Rajdhani',sans-serif;font-size:15px;font-weight:700;color:#c8a84b;letter-spacing:2px;margin-bottom:12px}
.pk-field{margin-bottom:10px}
.pk-label{font-size:10px;color:#56789a;text-transform:uppercase;letter-spacing:1px;margin-bottom:4px}
.pk-field input,.pk-field select{width:100%;padding:8px 10px;background:rgba(255,255,255,.06);border:1px solid rgba(200,168,75,.2);border-radius:7px;color:#f0ede4;font-size:13px;outline:none}
.pk-field input:focus,.pk-field select:focus{border-color:#c8a84b}
.pk-bet-row{display:flex;gap:5px;align-items:center}
.pk-bet-row input{flex:1;margin-bottom:0}
.pk-sm{padding:8px 9px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);border-radius:7px;color:#8fa8bc;font-size:11px;cursor:pointer;transition:all .15s}
.pk-sm:hover{border-color:#c8a84b;color:#c8a84b}
.btn-pk{width:100%;padding:12px;background:linear-gradient(135deg,#0f4424,#27ae60);border:none;border-radius:8px;font-family:'Rajdhani',sans-serif;font-size:15px;font-weight:700;color:#fff;cursor:pointer;letter-spacing:1px;transition:all .15s;margin-top:6px}
.btn-pk:hover:not(:disabled){filter:brightness(1.1)}
.btn-pk:disabled{opacity:.3;cursor:not-allowed}
#pk-result{margin-top:8px;min-height:36px;text-align:center}
#pk-stats{margin-top:10px;font-size:11px;color:#8fa8bc}
#pk-stats .sv{color:#00d4aa;font-weight:600}
#pk-canvas-wrap{background:#0a0a1f;border:1px solid rgba(200,168,75,.1);border-radius:14px;padding:10px;display:flex;flex-direction:column;align-items:center}
#pk-canvas{border-radius:8px}
</style>
<div id="pk-wrap">
  <div id="pk-panel">
    <h3>⬇ PLINKO</h3>
    <div class="pk-field">
      <div class="pk-label">Mise</div>
      <div class="pk-bet-row">
        <input type="number" id="pk-bet" value="10" min="1">
        <button class="pk-sm" onclick="pkH()">½</button>
        <button class="pk-sm" onclick="pkD()">×2</button>
      </div>
    </div>
    <div class="pk-field">
      <div class="pk-label">Risque</div>
      <select id="pk-risk">
        <option value="low">Faible (max ×1.3)</option>
        <option value="medium" selected>Moyen (max ×5)</option>
        <option value="high">Élevé (max ×5 bornes)</option>
      </select>
    </div>
    <button class="btn-pk" id="pk-btn" onclick="pkDrop()">⬇ LÂCHER</button>
    <div id="pk-result"></div>
    <div id="pk-stats">
      <div>Cases: <span class="sv">17</span> · Rangées: <span class="sv">16</span></div>
      <div>House edge: <span class="sv">3%</span></div>
    </div>
  </div>
  <div id="pk-canvas-wrap">
    <canvas id="pk-canvas"></canvas>
  </div>
</div>`;

  window.pkH=()=>{const i=document.getElementById('pk-bet');i.value=Math.max(1,Math.floor(i.value/2));};
  window.pkD=()=>{const i=document.getElementById('pk-bet');i.value=Math.min(i.value*2,App.user?.balance||9999);};

  const MULTS = {
    low:   [0.5,0.7,1.0,1.3,1.0,0.7,0.5,0.4,0.5,0.7,1.0,1.3,1.0,0.7,0.5,0.7,0.5],
    medium:[0.3,0.5,1.0,2.0,0.5,0.3,0.3,0.2,0.3,0.3,0.5,2.0,1.0,0.5,0.3,0.5,0.3],
    high:  [0.2,0.3,0.5,5.0,0.2,0.1,0.1,0.1,0.1,0.1,0.2,5.0,0.5,0.3,0.2,0.3,0.2],
  };

  const ROWS=16,COLS=17;
  const canvas=document.getElementById('pk-canvas');
  const ctx=canvas.getContext('2d');
  let W=440,H=490;
  canvas.width=W;canvas.height=H;

  const TOP=28,BOT=54,PEG_R=4,BALL_R=7;
  function rowY(r){return TOP+(r/(ROWS))*(H-TOP-BOT);}
  function multCol(m){if(m>=5)return'#f0b90b';if(m>=2)return'#e67e22';if(m>=1)return'#27ae60';return'#636e72';}

  function drawBoard(hitSlot=-1,mults,balls=[]){
    ctx.clearRect(0,0,W,H);
    ctx.fillStyle='#0a0a1f';ctx.fillRect(0,0,W,H);
    // Pegs
    for(let r=0;r<ROWS;r++){
      const count=r+2,step=W/(count+1);
      for(let c=0;c<count;c++){
        const x=step*(c+1),y=rowY(r+1);
        const g=ctx.createRadialGradient(x-1,y-1,0,x,y,PEG_R);
        g.addColorStop(0,'#6a8aaa');g.addColorStop(1,'#2d4560');
        ctx.beginPath();ctx.arc(x,y,PEG_R,0,Math.PI*2);ctx.fillStyle=g;ctx.fill();
      }
    }
    // Slots
    const sw=W/COLS;
    for(let i=0;i<COLS;i++){
      const x=sw*i,y=H-BOT;
      const m=mults[i];const col=multCol(m);const hit=i===hitSlot;
      ctx.fillStyle=hit?col:col+'44';
      ctx.beginPath();if(ctx.roundRect)ctx.roundRect(x+2,y+2,sw-4,BOT-6,4);else{ctx.rect(x+2,y+2,sw-4,BOT-6);}ctx.fill();
      ctx.fillStyle=hit?'#000':'rgba(255,255,255,.85)';
      ctx.font=`bold ${hit?10:9}px Inter`;ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillText('×'+m,x+sw/2,y+BOT/2+2);
    }
    // Balls
    balls.forEach(b=>{
      const g2=ctx.createRadialGradient(b.x-BALL_R*.3,b.y-BALL_R*.3,0,b.x,b.y,BALL_R);
      g2.addColorStop(0,'#5fffff');g2.addColorStop(0.5,'#00d4aa');g2.addColorStop(1,'#007a5a');
      ctx.beginPath();ctx.arc(b.x,b.y,BALL_R,0,Math.PI*2);ctx.fillStyle=g2;ctx.fill();
      ctx.strokeStyle='rgba(255,255,255,.4)';ctx.lineWidth=1;ctx.stroke();
    });
  }

  let currentMults=MULTS['medium'];
  document.getElementById('pk-risk').onchange=()=>{
    currentMults=MULTS[document.getElementById('pk-risk').value];
    drawBoard(-1,currentMults);
  };
  drawBoard(-1,currentMults);

  let dropping=false,cancelAnim=null;

  function animBall(path,mults,onDone){
    const STEPS=path.length;let step=0,t=0,lastTs=null;const DUR=90;
    const sw=W/COLS;
    function getPos(s){
      if(s===0)return{x:W/2,y:TOP};
      const r=s,count=r+1,sp=W/(count+1),col=path[s];
      return{x:sp*(col+1),y:rowY(r)};
    }
    function frame(ts){
      if(!lastTs)lastTs=ts;t+=ts-lastTs;lastTs=ts;
      const frac=Math.min(t/DUR,1);
      const p1=getPos(step);
      const p2=step+1<STEPS?getPos(step+1):{x:sw*(path[STEPS-1]+.5),y:H-BOT/2};
      const bx=p1.x+(p2.x-p1.x)*frac,by=p1.y+(p2.y-p1.y)*frac;
      // Small bounce
      const bounce=Math.sin(frac*Math.PI)*3;
      drawBoard(step+1>=STEPS?path[STEPS-1]:-1,mults,[{x:bx,y:by-bounce}]);
      // Peg tick sound
      if(frac>.9&&step>0&&step<STEPS-1){}
      if(frac>=1){step++;t=0;if(step>=STEPS){drawBoard(path[STEPS-1],mults,[]);onDone();return;}}
      animId=requestAnimationFrame(frame);
    }
    let animId=requestAnimationFrame(frame);
    return()=>cancelAnimationFrame(animId);
  }

  window.pkDrop=async()=>{
    if(dropping)return;
    const bet=parseInt(document.getElementById('pk-bet').value);
    const risk=document.getElementById('pk-risk').value;
    if(!bet||bet<1)return;
    dropping=true;document.getElementById('pk-btn').disabled=true;
    document.getElementById('pk-result').innerHTML='';
    if(cancelAnim){cancelAnim();cancelAnim=null;}
    try{
      const data=await api('POST','/api/games/plinko',{bet,risk});
      currentMults=data.multipliers;
      cancelAnim=animBall(data.path,data.multipliers,()=>{
        const profit=data.profit,sign=profit>=0?'+':'',cls=profit>0?'win':profit<0?'lose':'push';
        document.getElementById('pk-result').innerHTML=`<div class="result-banner ${cls}">Case ${data.slot} · ×${data.mult} · ${sign}${profit}€</div>`;
        updateBalanceDisplay(data.balance);
        SFX.plinkoLand(data.mult);
        if(data.mult>=5)Confetti.bigWin();else if(data.mult>=2)Confetti.win();
        dropping=false;document.getElementById('pk-btn').disabled=false;
      });
    }catch(e){
      document.getElementById('pk-result').innerHTML=`<div class="result-banner lose">${e.message}</div>`;
      dropping=false;document.getElementById('pk-btn').disabled=false;
    }
  };
};
