'use strict';

// ── STATE ──────────────────────────────────────────────────────────────────
window.App = {
  token: localStorage.getItem('vx_token'),
  user: null,
  currentPage: 'lobby',
};

// ── API HELPER ─────────────────────────────────────────────────────────────
async function api(method, path, body) {
  const r = await fetch(path, {
    method, headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${App.token}`,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await r.json();
  if (!r.ok) throw new Error(data.error || 'Erreur serveur');
  return data;
}
window.api = api;

function fmtBalance(n) {
  return new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n) + ' €';
}
window.fmtBalance = fmtBalance;

function updateBalanceDisplay(balance) {
  App.user.balance = balance;
  document.getElementById('balance-display').textContent = fmtBalance(balance);
}
window.updateBalanceDisplay = updateBalanceDisplay;

// ── AUTH ───────────────────────────────────────────────────────────────────
window.switchTab = function(tab) {
  document.querySelectorAll('.tab-btn').forEach((b, i) => b.classList.toggle('active', (i === 0) === (tab === 'login')));
  document.getElementById('login-form').classList.toggle('hidden', tab !== 'login');
  document.getElementById('register-form').classList.toggle('hidden', tab !== 'register');
  document.getElementById('auth-err').textContent = '';
};

window.doLogin = async function() {
  const email = document.getElementById('l-email').value.trim();
  const pass = document.getElementById('l-pass').value;
  const errEl = document.getElementById('auth-err');
  errEl.textContent = '';
  try {
    const data = await api('POST', '/api/auth/login', { email, password: pass });
    App.token = data.token; App.user = data.user;
    localStorage.setItem('vx_token', data.token);
    initApp();
  } catch (e) { errEl.textContent = e.message; }
};

window.doRegister = async function() {
  const username = document.getElementById('r-user').value.trim();
  const email = document.getElementById('r-email').value.trim();
  const pass = document.getElementById('r-pass').value;
  const errEl = document.getElementById('auth-err');
  errEl.textContent = '';
  try {
    const data = await api('POST', '/api/auth/register', { username, email, password: pass });
    App.token = data.token; App.user = data.user;
    localStorage.setItem('vx_token', data.token);
    initApp();
  } catch (e) { errEl.textContent = e.message; }
};

window.logout = function() {
  localStorage.removeItem('vx_token');
  App.token = null; App.user = null;
  showScreen('auth-screen');
  document.getElementById('l-email').value = '';
  document.getElementById('l-pass').value = '';
};

// ── ROUTING ────────────────────────────────────────────────────────────────
const PAGE_TITLES = {
  lobby:'Lobby', blackjack:'Blackjack', roulette:'Roulette',
  mines:'Mines', slots:'Slots', plinko:'Plinko', dice:'Dice', profile:'Profil',
};

let activeGameCleanup = null;

window.goTo = function(page) {
  if (activeGameCleanup) { try { activeGameCleanup(); } catch {} activeGameCleanup = null; }

  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.getElementById(`page-${page}`)?.classList.add('active');
  document.getElementById(`nav-${page}`)?.classList.add('active');
  document.getElementById('page-title').textContent = PAGE_TITLES[page] || page;
  App.currentPage = page;
  if (window.innerWidth <= 768) document.querySelector('.sidebar').classList.remove('open');

  if (page === 'lobby') loadLeaderboard();
  else if (page === 'blackjack') activeGameCleanup = initBlackjack();
  else if (page === 'roulette') activeGameCleanup = initRoulette();
  else if (page === 'mines') initMines();
  else if (page === 'slots') initSlots();
  else if (page === 'plinko') initPlinko();
  else if (page === 'dice') initDice();
  else if (page === 'profile') initProfile();
};

window.toggleSidebar = function() {
  document.querySelector('.sidebar').classList.toggle('open');
};

// ── LEADERBOARD ────────────────────────────────────────────────────────────
async function loadLeaderboard() {
  try {
    const rows = await api('GET', '/api/user/leaderboard');
    const el = document.getElementById('leaderboard-list');
    const medals = ['🥇','🥈','🥉'];
    el.innerHTML = rows.map((r, i) => `
      <div class="lb-row">
        <span class="lb-rank">${medals[i] || (i+1)}</span>
        <span class="lb-name">${r.username}</span>
        <span class="lb-bal">${fmtBalance(r.balance)}</span>
      </div>`).join('');
  } catch {}
}

// ── INIT ───────────────────────────────────────────────────────────────────
async function initApp() {
  try {
    const user = await api('GET', '/api/user/me');
    App.user = user;
    document.getElementById('username-display').textContent = user.username;
    document.getElementById('balance-display').textContent = fmtBalance(user.balance);
    showScreen('app-screen');
    goTo('lobby');
  } catch {
    localStorage.removeItem('vx_token');
    showScreen('auth-screen');
  }
}

function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById(id).classList.add('active');
}

// Entrée keypress sur login
document.getElementById('l-pass')?.addEventListener('keydown', e => { if (e.key === 'Enter') doLogin(); });
document.getElementById('r-pass')?.addEventListener('keydown', e => { if (e.key === 'Enter') doRegister(); });

// Auto-login si token existant
if (App.token) initApp(); else showScreen('auth-screen');
