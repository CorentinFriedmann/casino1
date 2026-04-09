'use strict';
window.initBlackjack = function() {
  const root = document.getElementById('bj-root');
  let socket = null, myId = null, state = null, betAmount = 10, timerInterval = null;

  root.innerHTML = `
<style>
#bj-wrap{display:grid;grid-template-columns:1fr 300px;gap:0;height:calc(100vh - 120px);min-height:560px}
#bj-main{position:relative;overflow:hidden}
#bj-canvas{width:100%;height:100%;display:block;border-radius:16px 0 0 16px}
#bj-msg-float{position:absolute;top:46%;left:50%;transform:translate(-50%,-50%);font-family:'Rajdhani',sans-serif;font-size:22px;font-weight:700;color:#f0b90b;text-shadow:0 2px 12px rgba(0,0,0,.8);letter-spacing:2px;text-align:center;pointer-events:none;opacity:0;transition:opacity .4s}
#bj-msg-float.show{opacity:1}
#bj-side{background:#0d1a10;border:1px solid rgba(200,168,75,.15);border-radius:0 16px 16px 0;display:flex;flex-direction:column;overflow:hidden}
#bj-bet-panel{padding:12px;border-bottom:1px solid rgba(255,255,255,.06)}
.bj-ptitle{font-family:'Rajdhani',sans-serif;font-size:14px;font-weight:700;color:#c8a84b;letter-spacing:2px;margin-bottom:8px}
.bj-chips{display:flex;gap:5px;flex-wrap:wrap;margin-bottom:7px}
.bj-chip{width:40px;height:40px;border-radius:50%;border:3px dashed rgba(255,255,255,.35);display:flex;align-items:center;justify-content:center;font-size:9px;font-weight:700;color:#fff;cursor:pointer;transition:transform .1s;user-select:none}
.bj-chip:hover{transform:translateY(-3px)}
.bj-chip:active{transform:scale(.93)}
.c5{background:#27ae60}.c10{background:#2980b9}.c25{background:#8e44ad}.c50{background:#c0392b}.c100{background:#2c3e50}.c500{background:#c8a84b}
.bj-bet-row{display:flex;gap:5px;align-items:center;margin-bottom:7px}
.bj-bet-row input{flex:1;padding:7px 8px;background:rgba(255,255,255,.06);border:1px solid rgba(200,168,75,.2);border-radius:7px;color:#f0ede4;font-size:13px;font-weight:600;text-align:center;outline:none}
.bj-bet-row input:focus{border-color:#c8a84b}
.bj-sm{padding:7px 8px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);border-radius:7px;color:#8fa8bc;font-size:11px;cursor:pointer;transition:all .15s;white-space:nowrap}
.bj-sm:hover{border-color:#c8a84b;color:#c8a84b}
#bj-timer-bar{height:3px;background:#c8a84b;border-radius:2px;margin-bottom:7px;transition:width 1s linear}
.btn-bj{width:100%;padding:10px;border:none;border-radius:8px;font-family:'Rajdhani',sans-serif;font-size:14px;font-weight:700;letter-spacing:1px;cursor:pointer;transition:all .15s;margin-bottom:4px}
.btn-bj:disabled{opacity:.3;cursor:not-allowed}
.btn-bj-gold{background:linear-gradient(135deg,#9a7a30,#c8a84b);color:#0d1a10}
.btn-bj-gold:hover:not(:disabled){filter:brightness(1.12)}
#bj-actions{display:grid;grid-template-columns:1fr 1fr;gap:5px;padding:10px;border-bottom:1px solid rgba(255,255,255,.06)}
.btn-bja{flex:1;padding:9px 4px;border:1px solid;border-radius:7px;font-family:'Rajdhani',sans-serif;font-size:13px;font-weight:700;cursor:pointer;transition:all .15s;letter-spacing:.5px}
.btn-bja:disabled{opacity:.3;cursor:not-allowed}
.btn-hit{background:rgba(39,174,96,.15);border-color:rgba(39,174,96,.4);color:#27ae60}
.btn-hit:hover:not(:disabled){background:rgba(39,174,96,.3)}
.btn-stand{background:rgba(52,152,219,.15);border-color:rgba(52,152,219,.4);color:#3498db}
.btn-stand:hover:not(:disabled){background:rgba(52,152,219,.3)}
.btn-double{background:rgba(200,168,75,.15);border-color:rgba(200,168,75,.4);color:#c8a84b}
.btn-double:hover:not(:disabled){background:rgba(200,168,75,.3)}
.btn-split{background:rgba(142,68,173,.15);border-color:rgba(142,68,173,.4);color:#9b59b6}
.btn-split:hover:not(:disabled){background:rgba(142,68,173,.3)}
#bj-result-area{padding:8px 12px}
.bj-rb{padding:8px 12px;border-radius:7px;text-align:center;font-family:'Rajdhani',sans-serif;font-size:14px;font-weight:600;letter-spacing:1px}
.bj-rb-win{background:rgba(46,204,113,.15);color:#2ecc71;border:1px solid rgba(46,204,113,.3)}
.bj-rb-lose{background:rgba(231,76,60,.12);color:#e74c3c;border:1px solid rgba(231,76,60,.2)}
.bj-rb-push{background:rgba(52,152,219,.12);color:#3498db;border:1px solid rgba(52,152,219,.2)}
#bj-chat{flex:1;display:flex;flex-direction:column;min-height:0}
#bj-chat-msgs{flex:1;overflow-y:auto;padding:8px 10px;display:flex;flex-direction:column;gap:3px}
#bj-chat-msgs::-webkit-scrollbar{width:3px}
#bj-chat-msgs::-webkit-scrollbar-thumb{background:#2d3e52;border-radius:2px}
.bj-cm{font-size:11px;line-height:1.4}
.bj-cm .cn{color:#00d4aa;font-weight:600}.bj-cm .ct{color:#8fa8bc}
.bj-cm.sys .ct{color:rgba(200,168,75,.7);font-style:italic}
#bj-chat-row{display:flex;gap:5px;padding:7px 10px;border-top:1px solid rgba(255,255,255,.06)}
#bj-chat-row input{flex:1;padding:6px 8px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.08);border-radius:6px;color:#f0ede4;font-size:11px;outline:none}
#bj-chat-row input:focus{border-color:rgba(0,212,170,.4)}
#bj-chat-row button{padding:6px 10px;background:#00d4aa;border:none;border-radius:6px;color:#000;font-size:11px;font-weight:700;cursor:pointer}
</style>
<div id="bj-wrap">
  <div id="bj-main">
    <canvas id="bj-canvas"></canvas>
    <div id="bj-msg-float"></div>
  </div>
  <div id="bj-side">
    <div id="bj-bet-panel">
      <div class="bj-ptitle">♠ MISE</div>
      <div class="bj-chips">
        <div class="bj-chip c5"   onclick="bjChip(5)">5</div>
        <div class="bj-chip c10"  onclick="bjChip(10)">10</div>
        <div class="bj-chip c25"  onclick="bjChip(25)">25</div>
        <div class="bj-chip c50"  onclick="bjChip(50)">50</div>
        <div class="bj-chip c100" onclick="bjChip(100)">100</div>
        <div class="bj-chip c500" onclick="bjChip(500)">500</div>
      </div>
      <div class="bj-bet-row">
        <input type="number" id="bj-bet-inp" value="10" min="5" step="5">
        <button class="bj-sm" onclick="bjHalf()">½</button>
        <button class="bj-sm" onclick="bjDbl()">×2</button>
      </div>
      <div id="bj-timer-bar" style="width:100%"></div>
      <button class="btn-bj btn-bj-gold" id="bj-place-btn" onclick="bjPlace()">MISER</button>
      <div id="bj-result-area"></div>
    </div>
    <div id="bj-actions">
      <button class="btn-bja btn-hit"    id="bj-hit"    onclick="bjAct('hit')"    disabled>TIRER</button>
      <button class="btn-bja btn-stand"  id="bj-stand"  onclick="bjAct('stand')"  disabled>RESTER</button>
      <button class="btn-bja btn-double" id="bj-double" onclick="bjAct('double')" disabled>DOUBLER</button>
      <button class="btn-bja btn-split"  id="bj-split"  onclick="bjAct('split')"  disabled>SPLIT</button>
    </div>
    <div id="bj-chat">
      <div id="bj-chat-msgs"></div>
      <div id="bj-chat-row">
        <input id="bj-chat-txt" placeholder="Message..." maxlength="100" onkeydown="if(event.key==='Enter')bjSendChat()">
        <button onclick="bjSendChat()">↵</button>
      </div>
    </div>
  </div>
</div>`;

  // CANVAS
  const canvas = document.getElementById('bj-canvas');
  const ctx = canvas.getContext('2d');
  let W = 0, H = 0;
  const CARD_W = 48, CARD_H = 68;
  const RED_SUITS = new Set(['♥','♦']);

  function resize() {
    const el = document.getElementById('bj-main');
    W = canvas.width = el.clientWidth;
    H = canvas.height = el.clientHeight;
    drawAll();
  }
  const ro = new ResizeObserver(() => setTimeout(resize, 10));
  ro.observe(document.getElementById('bj-main'));
  setTimeout(resize, 80);

  function rr(x,y,w,h,r) {
    ctx.beginPath();ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);ctx.arcTo(x+w,y,x+w,y+r,r);
    ctx.lineTo(x+w,y+h-r);ctx.arcTo(x+w,y+h,x+w-r,y+h,r);ctx.lineTo(x+r,y+h);
    ctx.arcTo(x,y+h,x,y+h-r,r);ctx.lineTo(x,y+r);ctx.arcTo(x,y,x+r,y,r);ctx.closePath();
  }

  function drawCard(x,y,card,faceDown,sc) {
    sc = sc||1; const cw=CARD_W*sc, ch=CARD_H*sc;
    ctx.save();
    if(faceDown){
      ctx.fillStyle='#1a3a8a'; rr(x,y,cw,ch,4*sc); ctx.fill();
      ctx.strokeStyle='rgba(255,255,255,.15)';ctx.lineWidth=sc;ctx.stroke();
      ctx.strokeStyle='rgba(255,255,255,.06)';ctx.lineWidth=0.5;
      for(let i=0;i<cw;i+=7*sc){ctx.beginPath();ctx.moveTo(x+i,y);ctx.lineTo(x+i+ch,y+ch);ctx.stroke();}
      ctx.restore();return;
    }
    ctx.shadowBlur=6;ctx.shadowColor='rgba(0,0,0,.5)';
    ctx.fillStyle='#fff';rr(x,y,cw,ch,4*sc);ctx.fill();ctx.shadowBlur=0;
    ctx.strokeStyle='#ddd';ctx.lineWidth=0.5*sc;ctx.stroke();
    const red=RED_SUITS.has(card.s);
    ctx.fillStyle=red?'#c0392b':'#111';
    ctx.font=`bold ${12*sc}px Georgia,serif`;ctx.textAlign='left';ctx.textBaseline='top';
    ctx.fillText(card.v,x+3*sc,y+3*sc);
    ctx.font=`${10*sc}px Georgia,serif`;
    ctx.fillText(card.s,x+3*sc,y+14*sc);
    ctx.font=`${22*sc}px Georgia,serif`;ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText(card.s,x+cw/2,y+ch/2);
    ctx.restore();
  }

  function htotal(cards){
    if(!cards)return 0;let t=0,a=0;
    for(const c of cards){if(c.hidden)continue;if(c.v==='A'){a++;t+=11;}else if(['J','Q','K'].includes(c.v))t+=10;else t+=parseInt(c.v);}
    while(t>21&&a--)t-=10;return t;
  }

  function drawAll() {
    if(!W||!H)return;
    ctx.clearRect(0,0,W,H);
    // Wood bg
    ctx.fillStyle='#1a0e05';ctx.fillRect(0,0,W,H);
    // Felt
    const cx=W/2,cy=H*0.52,rx=W*.47,ry=H*.43;
    const fg=ctx.createRadialGradient(cx,cy-ry*.2,0,cx,cy,rx);
    fg.addColorStop(0,'#1e7a42');fg.addColorStop(.7,'#155c30');fg.addColorStop(1,'#0f4220');
    ctx.fillStyle=fg;ctx.beginPath();ctx.ellipse(cx,cy,rx,ry,0,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle='#c8a84b';ctx.lineWidth=3.5;ctx.beginPath();ctx.ellipse(cx,cy,rx,ry,0,0,Math.PI*2);ctx.stroke();
    ctx.strokeStyle='rgba(200,168,75,.2)';ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(cx,cy,rx-12,ry-12,0,0,Math.PI*2);ctx.stroke();
    ctx.font='700 11px Georgia,serif';ctx.textAlign='center';ctx.fillStyle='rgba(200,168,75,.45)';ctx.letterSpacing='2px';
    ctx.fillText('BLACKJACK PAYS 3 TO 2',cx,cy-ry*.55);
    ctx.font='10px Georgia,serif';ctx.fillText('DEALER MUST STAND ON 17  ·  INSURANCE PAYS 2 TO 1',cx,cy-ry*.39);

    if(!state){return;}
    const s=state;

    // DEALER
    const dCards=s.dealerCards||[];
    const dTot=s.dealerTotal;
    const dtw=dCards.length*(CARD_W+5)-5, dsx=cx-dtw/2, dsy=H*.08;
    drawZoneLabel('CROUPIER',cx,dsy-14,dTot);
    dCards.forEach((c,i)=>drawCard(dsx+i*(CARD_W+5),dsy,c,!!c.hidden,1));

    // PLAYERS
    const players=s.players||[];
    const count=players.length||1;
    const aStart=Math.PI*.12,aEnd=Math.PI*.88;
    const aStep=count<=1?0:(aEnd-aStart)/(count-1);
    players.forEach((p,i)=>{
      const angle=count===1?Math.PI/2:aStart+i*aStep;
      const px=cx+Math.cos(angle)*rx*.85;
      const py=cy+Math.sin(angle)*ry*.78;
      const isMe=p.id===myId;
      const isActive=String(p.id)===String(s.currentTurn)||`${p.id}_split`===s.currentTurn;

      // Seat bg
      ctx.save();
      if(isActive){ctx.shadowBlur=18;ctx.shadowColor='#c8a84b';}
      ctx.fillStyle=isActive?'rgba(200,168,75,.12)':'rgba(0,0,0,.3)';
      rr(px-78,py-13,156,26,7);ctx.fill();
      if(isActive){ctx.strokeStyle='#c8a84b';ctx.lineWidth=1.2;ctx.stroke();}
      ctx.restore();
      ctx.font=`600 11px Inter,sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillStyle=isMe?'#00d4aa':isActive?'#c8a84b':'rgba(255,255,255,.7)';
      ctx.fillText((isMe?'★ ':'')+p.username+'  '+p.balance+'€',px,py);

      // Bet chip
      if(p.bet>0){
        const bx=px+56,by=py+16;
        ctx.beginPath();ctx.arc(bx,by,13,0,Math.PI*2);
        ctx.fillStyle='#c0392b';ctx.fill();
        ctx.strokeStyle='rgba(255,255,255,.3)';ctx.lineWidth=1.5;ctx.setLineDash([2.5,2]);ctx.stroke();ctx.setLineDash([]);
        ctx.font='bold 8px Inter';ctx.textAlign='center';ctx.textBaseline='middle';
        ctx.fillStyle='#fff';ctx.fillText(p.bet+'€',bx,by);
      }

      // Main cards
      const mc=p.cards||[];
      if(mc.length){
        const sc=.82,tw=mc.length*(CARD_W*sc+4)-4,sx=px-tw/2,sy=py+42;
        mc.forEach((c,ci)=>drawCard(sx+ci*(CARD_W*sc+4),sy,c,false,sc));
        const tot=htotal(mc);
        if(tot>0){
          const col=tot>21?'#e74c3c':tot===21?'#f0b90b':'#fff';
          ctx.fillStyle='rgba(0,0,0,.65)';rr(px-14,sy+CARD_H*.83+2,28,17,4);ctx.fill();
          ctx.font='bold 11px Inter';ctx.textAlign='center';ctx.textBaseline='top';
          ctx.fillStyle=col;ctx.fillText(tot,px,sy+CARD_H*.83+5);
        }
      }

      // Split cards
      if(p.splitCards?.length){
        const sc=.72,sc2=p.splitCards,tw=sc2.length*(CARD_W*sc+3)-3,sx=px+68-tw/2,sy=py+42;
        sc2.forEach((c,ci)=>drawCard(sx+ci*(CARD_W*sc+3),sy,c,false,sc));
      }

      // Status badge
      const stmap={blackjack:'BLACKJACK ♠',win:'GAGNÉ ✓',bust:'BUST ✗',lose:'PERDU',push:'ÉGALITÉ',playing:'À JOUER'};
      const colmap={blackjack:'#f0b90b',win:'#27ae60',bust:'#e74c3c',lose:'#636e72',push:'#3498db',playing:'#c8a84b'};
      if(stmap[p.status]){
        ctx.font='bold 9px Inter';ctx.textAlign='center';
        const tw2=ctx.measureText(stmap[p.status]).width+12;
        ctx.fillStyle=colmap[p.status];rr(px-tw2/2,py-28,tw2,15,7);ctx.fill();
        ctx.fillStyle='#fff';ctx.textBaseline='middle';ctx.fillText(stmap[p.status],px,py-21);
      }

      // Profit
      if(p.lastProfit!=null&&s.phase==='results'){
        const sg=p.lastProfit>=0?'+':'';
        ctx.font='bold 15px Rajdhani,sans-serif';ctx.fillStyle=p.lastProfit>0?'#27ae60':'#e74c3c';
        ctx.textAlign='center';ctx.textBaseline='middle';
        ctx.fillText(sg+p.lastProfit+'€',px,py-44);
      }
    });
  }

  function drawZoneLabel(lbl,x,y,score){
    ctx.font='600 10px Inter,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillStyle='rgba(200,168,75,.65)';ctx.letterSpacing='2px';
    ctx.fillText(lbl+(score?' '+score:''),x,y);
  }

  let floatT=null;
  function showFloat(msg){
    const el=document.getElementById('bj-msg-float');
    el.textContent=msg;el.classList.add('show');
    clearTimeout(floatT);floatT=setTimeout(()=>el.classList.remove('show'),2500);
  }

  window.bjChip=v=>{betAmount=v;document.getElementById('bj-bet-inp').value=v;SFX.chipPlace();};
  window.bjHalf=()=>{const i=document.getElementById('bj-bet-inp');i.value=Math.max(5,Math.floor(i.value/2));betAmount=+i.value;};
  window.bjDbl=()=>{const i=document.getElementById('bj-bet-inp');i.value=Math.min(i.value*2,App.user?.balance||9999);betAmount=+i.value;};
  window.bjPlace=()=>{const a=parseInt(document.getElementById('bj-bet-inp').value);if(!a||a<5)return;SFX.chipPlace();socket?.emit('bet',{amount:a});document.getElementById('bj-place-btn').disabled=true;};
  window.bjAct=type=>{SFX.buttonClick();socket?.emit('action',{type});};
  window.bjSendChat=()=>{const i=document.getElementById('bj-chat-txt');const m=i.value.trim();if(!m)return;socket?.emit('chat',{msg:m});i.value='';};

  function addChat(u,m,sys){
    const el=document.getElementById('bj-chat-msgs');
    const d=document.createElement('div');d.className='bj-cm'+(sys?' sys':'');
    d.innerHTML=sys?`<span class="ct">${m}</span>`:`<span class="cn">${u}</span> <span class="ct">${m}</span>`;
    el.appendChild(d);el.scrollTop=el.scrollHeight;
    while(el.children.length>80)el.removeChild(el.firstChild);
  }

  function startTimer(ms){
    clearInterval(timerInterval);const bar=document.getElementById('bj-timer-bar');const end=Date.now()+ms;
    const upd=()=>{const r=Math.max(0,end-Date.now());bar.style.width=(r/ms*100)+'%';bar.style.background=r<5000?'#e74c3c':'#c8a84b';};
    upd();timerInterval=setInterval(upd,100);
  }

  function render(s){
    state=s; drawAll();
    const me=s.players.find(p=>p.id===myId);
    const pb=document.getElementById('bj-place-btn');
    if(s.phase==='betting'&&me&&!me.isReady){pb.disabled=false;pb.textContent='MISER';}
    else if(s.phase==='betting'&&me?.isReady){pb.disabled=true;pb.textContent='MISÉ '+me.bet+'€ ✓';}
    else{pb.disabled=true;pb.textContent={playing:'EN JEU...',dealer:'CROUPIER...',results:'RÉSULTATS...',waiting:'ATTENTE...'}[s.phase]||'...';}

    const isMT=String(s.currentTurn)===String(myId)||s.currentTurn===String(myId)+'_split';
    const isST=s.currentTurn===String(myId)+'_split';
    const canP=isMT&&s.phase==='playing'&&(me?.status==='playing'||(isST&&me?.splitStatus==='playing'));
    ['hit','stand','double','split'].forEach(id=>document.getElementById('bj-'+id).disabled=!canP);
    if(canP&&me){
      const cards=isST?me.splitCards:me.cards;
      document.getElementById('bj-double').disabled=!canP||cards?.length!==2;
      const canSpl=me.cards?.length===2&&!me.splitCards&&!isST&&(()=>{const v=c=>['J','Q','K'].includes(c.v)?'10':c.v;return v(me.cards[0])===v(me.cards[1]);})();
      document.getElementById('bj-split').disabled=!canP||!canSpl;
    }

    if(s.phase==='results'&&me){
      const cls={win:'win',blackjack:'win',push:'push',lose:'lose',bust:'lose'}[me.status]||'';
      const lbl={win:'✓ Gagné !',blackjack:'♠ BLACKJACK ! ×1.5',push:'= Égalité',lose:'✗ Perdu',bust:'✗ Bust !'}[me.status]||'';
      const sg=(me.lastProfit||0)>=0?'+':'';
      if(cls){
        document.getElementById('bj-result-area').innerHTML=`<div class="bj-rb bj-rb-${cls==='win'?'win':cls==='push'?'push':'lose'}">${lbl} ${sg}${me.lastProfit||0}€</div>`;
        if(me.lastProfit>0){if(me.status==='blackjack'||me.lastProfit>=200)Confetti.bigWin();else Confetti.win();}
        if(me.lastProfit<0)SFX.lose();
      }
    }else{document.getElementById('bj-result-area').innerHTML='';}
    if(me)updateBalanceDisplay(me.balance);
  }

  socket=io('/blackjack',{auth:{token:App.token}});
  socket.on('connect_error',e=>addChat('','⚠ '+e.message,true));
  socket.on('joined',()=>addChat('','Vous avez rejoint la table',true));
  socket.on('state',s=>{
    if(!myId){const me=s.players.find(p=>p.username===App.user?.username);if(me)myId=me.id;}
    if(s.msg){showFloat(s.msg);addChat('',s.msg,true);}
    if(s.phase==='betting')startTimer(20000);else clearInterval(timerInterval);
    if(s.phase==='playing'&&(!state||state.phase!=='playing'))SFX.cardDeal();
    render(s);
  });
  socket.on('chat',({username,msg})=>addChat(username,msg));
  socket.on('error',({msg})=>{addChat('','⚠ '+msg,true);document.getElementById('bj-place-btn').disabled=false;});

  return ()=>{
    clearInterval(timerInterval);clearTimeout(floatT);ro.disconnect();
    socket?.disconnect();
    ['bjChip','bjHalf','bjDbl','bjPlace','bjAct','bjSendChat'].forEach(k=>delete window[k]);
  };
};
