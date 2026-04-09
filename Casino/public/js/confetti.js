'use strict';
window.Confetti = (() => {
  let canvas, ctx, particles = [], running = false, raf = null;

  function init() {
    if (canvas) return;
    canvas = document.createElement('canvas');
    canvas.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;pointer-events:none;z-index:9999';
    document.body.appendChild(canvas);
    ctx = canvas.getContext('2d');
    resize();
    window.addEventListener('resize', resize);
  }

  function resize() {
    if (canvas) { canvas.width = window.innerWidth; canvas.height = window.innerHeight; }
  }

  function Particle(type) {
    this.type = type; // 'confetti' | 'coin'
    this.x = Math.random() * window.innerWidth;
    this.y = -20;
    this.vx = (Math.random() - 0.5) * 6;
    this.vy = Math.random() * 4 + 2;
    this.rot = Math.random() * Math.PI * 2;
    this.rotV = (Math.random() - 0.5) * 0.2;
    this.size = type === 'coin' ? 16 + Math.random() * 8 : 8 + Math.random() * 8;
    this.life = 1;
    this.decay = 0.004 + Math.random() * 0.006;
    this.colors = ['#f0b90b','#c8a84b','#e74c3c','#27ae60','#3498db','#9b59b6','#00d4aa'];
    this.color = this.colors[Math.floor(Math.random() * this.colors.length)];
    this.isCoin = type === 'coin';
  }

  Particle.prototype.update = function() {
    this.x += this.vx; this.y += this.vy;
    this.vy += 0.1; this.vx *= 0.99;
    this.rot += this.rotV; this.life -= this.decay;
  };

  Particle.prototype.draw = function(ctx) {
    ctx.save(); ctx.globalAlpha = this.life;
    ctx.translate(this.x, this.y); ctx.rotate(this.rot);
    if (this.isCoin) {
      const scaleX = Math.abs(Math.cos(this.rot * 3));
      ctx.scale(scaleX, 1);
      ctx.beginPath(); ctx.arc(0, 0, this.size / 2, 0, Math.PI * 2);
      ctx.fillStyle = this.color; ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.font = `bold ${this.size * 0.4}px serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('$', 0, 0);
    } else {
      ctx.fillStyle = this.color;
      ctx.fillRect(-this.size / 2, -this.size / 4, this.size, this.size / 2);
    }
    ctx.restore();
  };

  function loop() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles = particles.filter(p => { p.update(); p.draw(ctx); return p.life > 0 && p.y < canvas.height + 50; });
    if (particles.length > 0 || running) raf = requestAnimationFrame(loop);
    else { ctx.clearRect(0, 0, canvas.width, canvas.height); raf = null; }
  }

  function burst(count = 80, type = 'confetti', fromEl = null) {
    init();
    const cx = fromEl ? fromEl.getBoundingClientRect().left + fromEl.offsetWidth / 2 : window.innerWidth / 2;
    for (let i = 0; i < count; i++) {
      const p = new Particle(type);
      if (fromEl) { p.x = cx + (Math.random() - 0.5) * 100; p.y = fromEl.getBoundingClientRect().top; }
      p.vx += (Math.random() - 0.5) * 4;
      particles.push(p);
    }
    if (!raf) { running = true; raf = requestAnimationFrame(loop); setTimeout(() => { running = false; }, 3000); }
  }

  return {
    win(el) { burst(60, 'confetti', el); burst(20, 'coin', el); SFX?.win(); },
    bigWin(el) { burst(120, 'confetti', el); burst(50, 'coin', el); SFX?.bigWin(); },
    jackpot(el) {
      burst(200, 'confetti', el); burst(80, 'coin', el);
      setTimeout(() => burst(100, 'confetti'), 500);
      SFX?.jackpot();
    },
  };
})();
