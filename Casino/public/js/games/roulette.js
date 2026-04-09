'use strict';
window.initRoulette = function() {
  const root = document.getElementById('rl-root');
  let socket = null, myId = null, selType = null, selVal = null, betAmt = 10;
  let wheelAngle = 0, ballAngle = 0, ballRadius = 0, spinning = false, spinRaf = null;
  let resultNumber = null, wheelState = null;

  const RED = new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]);
  const NUMS_ORDER = [0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];
  function gc(n){return n===0?'#27ae60':RED.has(n)?'#c0392b':'#1a1a1a';}

  root.innerHTML = `
<style>
#rl-wrap{display:grid;grid-template-columns:1fr 320px;gap:0;height:calc(100vh - 120px);min-height:560px}
#rl-main{position:relative;overflow:hidden;background:#1a0a0a;border-radius:16px 0 0 16px}
#rl-canvas{width:100%;height:100%;display:block}
#rl-msg-float{position:absolute;top:10px;left:50%;transform:translateX(-50%);font-family:'Rajdhani',sans-serif;font-size:16px;font-weight:700;color:#f0b90b;text-shadow:0 2px 8px rgba(0,0,0,.8);letter-spacing:2px;pointer-events:none;text-align:center;background:rgba(0,0,0,.6);padding:6px 16px;border-radius:20px;border:1px solid rgba(200,168,75,.3)}
#rl-side{background:#100505;border:1px solid rgba(200,0,0,.15);border-radius:0 16px 16px 0;display:flex;flex-direction:column;overflow-y:auto}
#rl-board-wrap{padding:12px;border-bottom:1px solid rgba(255,255,255,.06)}
.rl-ptitle{font-family:'Rajdhani',sans-serif;font-size:13px;font-weight:700;color:#e74c3c;letter-spacing:2px;margin-bottom:8px}
#rl-history{display:flex;gap:3px;flex-wrap:wrap;margin-bottom:8px}
.rl-hb{width:24px;height:24px;border-radius:50%;font-size:9px;font-weight:700;display:flex;align-items:center;justify-content:center;color:#fff}
#rl-bet-row{display:flex;gap:5px;align-items:center;margin-bottom:8px}
#rl-bet-row input{width:70px;padding:7px;background:rgba(255,255,255,.06);border:1px solid rgba(231,76,60,.2);border-radius:7px;color:#f0ede4;font-size:13px;text-align:center;outline:none}
#rl-bet-row input:focus{border-color:#e74c3c}
.rl-sm{padding:7px 8px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);border-radius:7px;color:#8fa8bc;font-size:11px;cursor:pointer;transition:all .15s}
.rl-sm:hover{border-color:#e74c3c;color:#e74c3c}
.rl-board{margin-bottom:8px}
.rl-board-row{display:flex;gap:2px;margin-bottom:2px}
.rl-num{width:26px;height:26px;border-radius:4px;font-size:9px;font-weight:700;display:flex;align-items:center;justify-content:center;cursor:pointer;transition:all .15s;color:#fff;border:1px solid transparent}
.rl-num:hover,.rl-num.sel{outline:2px solid #f0b90b;outline-offset:1px;transform:scale(1.1)}
.rl-out{display:flex;gap:3px;flex-wrap:wrap;margin-bottom:6px}
.rl-ob{padding:5px 8px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);border-radius:5px;color:#8fa8bc;font-size:10px;font-weight:600;cursor:pointer;transition:all .15s;white-space:nowrap}
.rl-ob:hover,.rl-ob.sel{background:rgba(231,76,60,.12);border-color:#e74c3c;color:#e74c3c}
.rl-sel-info{font-size:11px;color:rgba(231,76,60,.8);min-height:16px;margin-bottom:6px}
.btn-rl{width:100%;padding:10px;border:none;border-radius:8px;font-family:'Rajdhani',sans-serif;font-size:14px;font-weight:700;cursor:pointer;transition:all .15s;margin-bottom:4px;letter-spacing:1px}
.btn-rl:disabled{opacity:.3;cursor:not-allowed}
.btn-rl-red{background:linear-gradient(135deg,#7b241c,#c0392b);color:#fff}
.btn-rl-red:hover:not(:disabled){filter:brightness(1.1)}
.btn-rl-dark{background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.1);color:#8fa8bc}
.btn-rl-dark:hover:not(:disabled){border-color:#e74c3c;color:#e74c3c}
.rl-mybets{font-size:11px;color:#8fa8bc;padding:6px 0}
.rl-cdtime{text-align:center;font-family:'Rajdhani',sans-serif;font-size:13px;color:rgba(200,168,75,.7);padding:4px}
.rl-players{display:flex;flex-wrap:wrap;gap:4px;padding:8px 12px;border-top:1px solid rgba(255,255,255,.06)}
.rl-plr{background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.06);border-radius:6px;padding:4px 8px;font-size:10px}
.rl-plr .pn{color:#00d4aa;font-weight:600}
.rl-result-big{text-align:center;padding:10px;border-top:1px solid rgba(255,255,255,.06)}
</style>
<div id="rl-wrap">
  <div id="rl-main">
    <canvas id="rl-canvas"></canvas>
    <div id="rl-msg-float">En attente...</div>
  </div>
  <div id="rl-side">
    <div id="rl-board-wrap">
      <div class="rl-ptitle">⚫ ROULETTE EUROPÉENNE</div>
      <div id="rl-history"></div>
      <div class="rl-cdtime" id="rl-cd"></div>
      <div class="rl-board" id="rl-board"></div>
      <div class="rl-out" id="rl-out"></div>
      <div class="rl-sel-info" id="rl-sel"></div>
      <div id="rl-bet-row">
        <span style="font-size:11px;color:#8fa8bc">Mise:</span>
        <input type="number" id="rl-amt" value="10" min="1">
        <button class="rl-sm" onclick="rlHalf()">½</button>
        <button class="rl-sm" onclick="rlDbl()">×2</button>
      </div>
      <button class="btn-rl btn-rl-red" id="rl-place" onclick="rlPlace()">PARIER</button>
      <button class="btn-rl btn-rl-dark" onclick="rlClear()">Effacer mes mises</button>
      <div class="rl-mybets" id="rl-mybets"></div>
    </div>
    <div class="rl-players" id="rl-players"></div>
    <div class="rl-result-big" id="rl-result-big"></div>
  </div>
</div>`;

  // BUILD BOARD
  const board = document.getElementById('rl-board');
  // Zero
  const zrow = document.createElement('div'); zrow.className='rl-board-row';
  const zdiv = document.createElement('div'); zdiv.className='rl-num'; zdiv.style.background='#27ae60'; zdiv.style.width='100%'; zdiv.textContent='0'; zdiv.onclick=()=>rlSelNum(0); zrow.appendChild(zdiv); board.appendChild(zrow);
  // 1-36 in 3 columns
  for(let row=1;row<=12;row++){
    const r=document.createElement('div');r.className='rl-board-row';
    [row, row+12, row+24].forEach(n=>{
      const d=document.createElement('div');d.className='rl-num';d.id='rln-'+n;
      d.style.background=gc(n);d.textContent=n;d.onclick=()=>rlSelNum(n);r.appendChild(d);
    });
    board.appendChild(r);
  }
  // Outside bets
  const outs=[['red','🔴 Rouge','×1'],['black','⚫ Noir','×1'],['even','Pair','×1'],['odd','Impair','×1'],['low','1–18','×1'],['high','19–36','×1'],['dozen1','1ère','×2'],['dozen2','2ème','×2'],['dozen3','3ème','×2']];
  const outEl=document.getElementById('rl-out');
  outs.forEach(([t,l,m])=>{const b=document.createElement('button');b.className='rl-ob';b.id='rlo-'+t;b.innerHTML=l+' <span style="color:#f0b90b;font-size:9px">'+m+'</span>';b.onclick=()=>rlSelOut(t);outEl.appendChild(b);});

  window.rlSelNum=n=>{
    document.querySelectorAll('.rl-num').forEach(e=>e.classList.remove('sel'));
    document.querySelectorAll('.rl-ob').forEach(e=>e.classList.remove('sel'));
    document.getElementById('rln-'+n)?.classList.add('sel');
    selType='number';selVal=n;
    document.getElementById('rl-sel').textContent='Sélectionné: Numéro '+n+' (×35)';
  };
  window.rlSelOut=t=>{
    document.querySelectorAll('.rl-num').forEach(e=>e.classList.remove('sel'));
    document.querySelectorAll('.rl-ob').forEach(e=>e.classList.remove('sel'));
    document.getElementById('rlo-'+t)?.classList.add('sel');
    selType=t;selVal=null;
    const lb={red:'Rouge',black:'Noir',even:'Pair',odd:'Impair',low:'1–18',high:'19–36',dozen1:'1ère Douzaine',dozen2:'2ème Douzaine',dozen3:'3ème Douzaine'};
    document.getElementById('rl-sel').textContent='Sélectionné: '+lb[t];
  };
  window.rlHalf=()=>{const i=document.getElementById('rl-amt');i.value=Math.max(1,Math.floor(i.value/2));};
  window.rlDbl=()=>{const i=document.getElementById('rl-amt');i.value=Math.min(i.value*2,App.user?.balance||9999);};
  window.rlPlace=()=>{
    if(!selType){alert('Sélectionnez un pari');return;}
    const a=parseInt(document.getElementById('rl-amt').value);if(!a||a<1)return;
    SFX.chipPlace();socket?.emit('bet',{type:selType,value:selVal,amount:a});
  };
  window.rlClear=()=>socket?.emit('clear_bets');

  // CANVAS WHEEL
  const canvas=document.getElementById('rl-canvas');
  const ctx=canvas.getContext('2d');
  let W=0,H=0;
  const ro=new ResizeObserver(()=>setTimeout(()=>{const m=document.getElementById('rl-main');W=canvas.width=m.clientWidth;H=canvas.height=m.clientHeight;drawWheel();},10));
  ro.observe(document.getElementById('rl-main'));
  setTimeout(()=>{const m=document.getElementById('rl-main');W=canvas.width=m.clientWidth;H=canvas.height=m.clientHeight;drawWheel();},80);

  function drawWheel(){
    if(!W||!H)return;
    ctx.clearRect(0,0,W,H);
    ctx.fillStyle='#0d0505';ctx.fillRect(0,0,W,H);
    const cx=W/2,cy=H*.46,R=Math.min(W,H)*.38;
    drawWheelAt(cx,cy,R);
    // Table layout below
    drawTable(cx,cy+R+20,W*.85,H*.38);
  }

  function drawWheelAt(cx,cy,R){
    const n=NUMS_ORDER.length;
    const segA=(Math.PI*2)/n;
    // Outer ring shadow
    ctx.save();ctx.shadowBlur=30;ctx.shadowColor='rgba(0,0,0,.8)';
    ctx.beginPath();ctx.arc(cx,cy,R+8,0,Math.PI*2);ctx.fillStyle='#3d1a08';ctx.fill();
    ctx.restore();
    // Wood outer
    ctx.beginPath();ctx.arc(cx,cy,R+8,0,Math.PI*2);
    const wg=ctx.createRadialGradient(cx,cy,R-5,cx,cy,R+8);
    wg.addColorStop(0,'#5a2f10');wg.addColorStop(1,'#2c1508');
    ctx.fillStyle=wg;ctx.fill();
    ctx.strokeStyle='#c8a84b';ctx.lineWidth=2;ctx.stroke();
    // Segments
    NUMS_ORDER.forEach((num,i)=>{
      const a=wheelAngle+i*segA-Math.PI/2;
      ctx.beginPath();ctx.moveTo(cx,cy);ctx.arc(cx,cy,R,a,a+segA);ctx.closePath();
      ctx.fillStyle=gc(num);ctx.fill();
      ctx.strokeStyle='rgba(0,0,0,.3)';ctx.lineWidth=.5;ctx.stroke();
      // Number
      ctx.save();ctx.translate(cx,cy);ctx.rotate(a+segA/2);
      ctx.translate(R*.78,0);ctx.rotate(Math.PI/2);
      ctx.font=`bold ${R*.09}px Arial`;ctx.fillStyle='#fff';ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillText(num,0,0);ctx.restore();
    });
    // Inner rings
    [R*.55,R*.45,R*.2].forEach(r=>{ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.fillStyle='#1a0a05';ctx.fill();ctx.strokeStyle='#c8a84b';ctx.lineWidth=1;ctx.stroke();});
    // Center
    ctx.beginPath();ctx.arc(cx,cy,R*.18,0,Math.PI*2);
    const cg=ctx.createRadialGradient(cx,cy,0,cx,cy,R*.18);
    cg.addColorStop(0,'#5a2f10');cg.addColorStop(1,'#1a0a05');
    ctx.fillStyle=cg;ctx.fill();ctx.strokeStyle='#c8a84b';ctx.lineWidth=2;ctx.stroke();
    ctx.font=`bold ${R*.12}px Georgia,serif`;ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillStyle='#c8a84b';ctx.fillText('♦',cx,cy);
    // Diamond markers
    for(let i=0;i<n;i++){
      const a=wheelAngle+i*segA+segA/2-Math.PI/2;
      const mx=cx+Math.cos(a)*(R+1),my=cy+Math.sin(a)*(R+1);
      ctx.beginPath();ctx.arc(mx,my,1.5,0,Math.PI*2);ctx.fillStyle='#c8a84b';ctx.fill();
    }
    // Ball
    if(!spinning&&resultNumber===null)return;
    const br=R*.85+ballRadius;
    const bx=cx+Math.cos(ballAngle)*br,by=cy+Math.sin(ballAngle)*br;
    ctx.save();ctx.shadowBlur=8;ctx.shadowColor='rgba(255,255,255,.6)';
    ctx.beginPath();ctx.arc(bx,by,R*.045,0,Math.PI*2);
    const bg2=ctx.createRadialGradient(bx-R*.01,by-R*.01,0,bx,by,R*.045);
    bg2.addColorStop(0,'#fff');bg2.addColorStop(1,'#ccc');
    ctx.fillStyle=bg2;ctx.fill();ctx.restore();
    // Result number highlight
    if(resultNumber!==null&&!spinning){
      const ri=NUMS_ORDER.indexOf(resultNumber);
      if(ri>=0){
        const a=wheelAngle+ri*segA-Math.PI/2;
        ctx.save();ctx.shadowBlur=20;ctx.shadowColor='#f0b90b';
        ctx.beginPath();ctx.moveTo(cx,cy);ctx.arc(cx,cy,R,a,a+segA);ctx.closePath();
        ctx.strokeStyle='#f0b90b';ctx.lineWidth=2.5;ctx.stroke();ctx.restore();
      }
    }
  }

  function drawTable(cx,ty,tw,th){
    if(th<50)return;
    // Felt bg
    ctx.fillStyle='#0f3018';ctx.beginPath();
    ctx.roundRect(cx-tw/2,ty,tw,th,12);ctx.fill();
    ctx.strokeStyle='rgba(200,168,75,.3)';ctx.lineWidth=1;ctx.stroke();
    // Zero
    const cw=tw/14,ch=th*.42,zw=cw*.85,zh=ch*.9;
    const sx=cx-tw/2+10,sy=ty+th*.05;
    ctx.fillStyle='#27ae60';ctx.beginPath();ctx.roundRect(sx,sy,zw,zh,3);ctx.fill();
    ctx.font=`bold ${Math.min(10,cw*.4)}px Arial`;ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillStyle='#fff';ctx.fillText('0',sx+zw/2,sy+zh/2);
    // Numbers 1-36
    for(let col=0;col<12;col++){
      for(let row=0;row<3;row++){
        const n=col*3+(3-row);
        const x=sx+zw+6+col*(cw+2),y=sy+row*(ch/3*.95+2);
        ctx.fillStyle=gc(n);ctx.beginPath();ctx.roundRect(x,y,cw*.9,ch/3*.9,3);ctx.fill();
        ctx.fillStyle='#fff';ctx.fillText(n,x+cw*.45,y+ch*.15);
      }
    }
    // Outside bets strip
    const osy=ty+th*.54,och=th*.38;
    const obets=[['rouge','#c0392b'],['noir','#222'],['pair','#1a3a2a'],['imp','#1a3a2a'],['1-18','#1a3a2a'],['19-36','#1a3a2a']];
    obets.forEach((b,i)=>{
      const ox=sx+i*(tw/6*.9+3),ow=tw/6*.88;
      ctx.fillStyle=b[1];ctx.beginPath();ctx.roundRect(ox,osy,ow,och*.45,3);ctx.fill();
      ctx.strokeStyle='rgba(255,255,255,.1)';ctx.lineWidth=.5;ctx.stroke();
      ctx.fillStyle='#fff';ctx.font=`bold ${Math.min(9,ow*.2)}px Arial`;ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillText(b[0],ox+ow/2,osy+och*.22);
    });
  }

  // SPIN ANIMATION
  function startSpin(){
    spinning=true;resultNumber=null;ballRadius=0;SFX.rouletteBall();
    const startBall=ballAngle;let t=0;const dur=4000;const start=Date.now();
    const wheelSpeed=0.008,ballSpeed=0.04;
    function frame(){
      const elapsed=Date.now()-start;const frac=Math.min(elapsed/dur,1);
      const ease=frac<1?1-Math.pow(1-frac,3):1;
      wheelAngle+=wheelSpeed*(1-ease*.3);
      ballAngle-=ballSpeed*(1-ease*.7);
      ballRadius=Math.sin(frac*Math.PI)*.05;
      drawWheel();
      if(frac<1){spinRaf=requestAnimationFrame(frame);}
      else{spinning=false;SFX.rouletteStop();drawWheel();}
    }
    spinRaf=requestAnimationFrame(frame);
  }

  function stopSpinAt(num){
    spinning=false;
    const idx=NUMS_ORDER.indexOf(num);
    if(idx>=0){const segA=(Math.PI*2)/NUMS_ORDER.length;ballAngle=wheelAngle+idx*segA+segA/2-Math.PI/2;}
    resultNumber=num;ballRadius=0;drawWheel();
  }

  function renderState(s){
    wheelState=s;
    document.getElementById('rl-msg-float').textContent=s.msg||'';
    // History
    const h=document.getElementById('rl-history');
    h.innerHTML=(s.history||[]).slice().reverse().slice(0,12).map(n=>`<div class="rl-hb" style="background:${gc(n)}">${n}</div>`).join('');
    // Countdown
    const cd=document.getElementById('rl-cd');
    if(s.phase==='betting'&&s.betEndAt){const r=Math.max(0,Math.ceil((s.betEndAt-Date.now())/1000));cd.textContent='⏱ Fermeture dans '+r+'s';}
    else if(s.phase==='spinning'){cd.textContent='Rien ne va plus !';}
    else cd.textContent='';
    // Spin
    if(s.phase==='spinning'&&!spinning&&!spinRaf)startSpin();
    if(s.phase==='results'&&s.result!==null&&resultNumber===null){stopSpinAt(s.result);}
    // My bets
    const me=s.players?.find(p=>p.username===App.user?.username);
    if(!myId&&me)myId=me.id;
    if(me)updateBalanceDisplay(me.balance);
    const myBets=me?.bets||[];
    const lbs={red:'Rouge',black:'Noir',even:'Pair',odd:'Impair',low:'1–18',high:'19–36',dozen1:'1ère D.',dozen2:'2ème D.',dozen3:'3ème D.',number:'N°'};
    document.getElementById('rl-mybets').innerHTML=myBets.length?'<div style="margin-bottom:3px;color:#8fa8bc">Mes mises:</div>'+myBets.map(b=>`<div style="display:flex;justify-content:space-between"><span>${lbs[b.type]||b.type}${b.type==='number'?' '+b.value:''}</span><span style="color:#00d4aa">${b.amount}€</span></div>`).join(''):'';
    // Players
    document.getElementById('rl-players').innerHTML=(s.players||[]).map(p=>{
      const tb=(p.bets||[]).reduce((s,b)=>s+b.amount,0);
      return `<div class="rl-plr"><span class="pn">${p.username}</span>${tb>0?` <span style="color:#8fa8bc">${tb}€</span>`:''}${p.lastProfit!=null?` <span style="font-weight:700;color:${p.lastProfit>=0?'#27ae60':'#e74c3c'}">${p.lastProfit>=0?'+':''}${p.lastProfit}€</span>`:''}`;
    }).join('');
    // Result banner
    if(s.phase==='results'&&s.result!==null){
      const n=s.result,c=n===0?'#27ae60':RED.has(n)?'#c0392b':'#1a1a2e';
      const pr=me?.lastProfit,sg=pr>=0?'+':'',cls=pr>0?'win':pr<0?'lose':'push';
      document.getElementById('rl-result-big').innerHTML=`<div style="display:inline-flex;align-items:center;gap:12px;background:${c};padding:8px 20px;border-radius:10px;margin-bottom:6px"><span style="font-family:'Rajdhani',sans-serif;font-size:40px;font-weight:700;color:#fff">${n}</span><span style="color:rgba(255,255,255,.8);font-size:11px;text-transform:uppercase">${n===0?'ZÉRO':RED.has(n)?'ROUGE':'NOIR'}</span></div>${pr!=null?`<div class="result-banner ${cls}">${sg}${pr}€</div>`:''}`;
      if(pr>0)Confetti.win();if(pr<0)SFX.lose();
    }else{document.getElementById('rl-result-big').innerHTML='';}
    document.getElementById('rl-place').disabled=s.phase!=='betting';
    drawWheel();
  }

  const cdTimer=setInterval(()=>{if(wheelState?.phase==='betting'&&wheelState.betEndAt){const r=Math.max(0,Math.ceil((wheelState.betEndAt-Date.now())/1000));const e=document.getElementById('rl-cd');if(e)e.textContent='⏱ Fermeture dans '+r+'s';}},1000);

  socket=io('/roulette',{auth:{token:App.token}});
  socket.on('connect_error',e=>{document.getElementById('rl-msg-float').textContent='⚠ '+e.message;});
  socket.on('joined',()=>{});
  socket.on('state',renderState);
  socket.on('error',({msg})=>{document.getElementById('rl-msg-float').textContent='⚠ '+msg;});

  return ()=>{
    clearInterval(cdTimer);if(spinRaf)cancelAnimationFrame(spinRaf);
    ro.disconnect();socket?.disconnect();
    ['rlSelNum','rlSelOut','rlHalf','rlDbl','rlPlace','rlClear'].forEach(k=>delete window[k]);
  };
};
