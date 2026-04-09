'use strict';

window.initProfile = async function() {
  const root = document.getElementById('pf-root');
  root.innerHTML = `<div style="display:flex;align-items:center;justify-content:center;padding:40px;color:var(--text3)">Chargement...</div>`;

  try {
    const [user, history] = await Promise.all([
      api('GET', '/api/user/me'),
      api('GET', '/api/user/history'),
    ]);

    const netProfit = user.total_won - user.total_wagered;
    const sign = netProfit >= 0 ? '+' : '';
    const joined = new Date(user.created_at).toLocaleDateString('fr-FR', { day:'numeric', month:'long', year:'numeric' });
    const initials = user.username.slice(0, 2).toUpperCase();

    const txRows = history.length
      ? history.map(tx => {
          const profit = tx.profit;
          const sign = profit >= 0 ? '+' : '';
          const cls = profit > 0 ? 'pos' : profit < 0 ? 'neg' : '';
          const date = new Date(tx.created_at).toLocaleString('fr-FR', { day:'2-digit', month:'2-digit', hour:'2-digit', minute:'2-digit' });
          const gameIcons = { blackjack:'♠', roulette:'⚫', mines:'💣', slots:'🎰', plinko:'⬇', dice:'🎲' };
          return `<div class="tx-row">
            <span class="tx-game">${gameIcons[tx.game] || '🎮'} ${tx.game}</span>
            <span style="color:var(--text3)">Mise: ${tx.bet}€</span>
            <span class="tx-profit ${cls}">${sign}${profit.toFixed(2)}€</span>
            <span class="tx-date">${date}</span>
          </div>`;
        }).join('')
      : `<div style="padding:20px;text-align:center;color:var(--text3)">Aucune partie jouée</div>`;

    root.innerHTML = `
      <div class="profile-grid">
        <div>
          <div class="profile-card">
            <div class="profile-avatar">${initials}</div>
            <div class="profile-username">${user.username}</div>
            <div class="profile-email">${user.email}</div>
            <div style="margin-top:16px">
              <div class="stat-row"><span class="stat-label">Solde actuel</span><span class="stat-val accent">${fmtBalance(user.balance)}</span></div>
              <div class="stat-row"><span class="stat-label">Total misé</span><span class="stat-val">${fmtBalance(user.total_wagered)}</span></div>
              <div class="stat-row"><span class="stat-label">Total gagné</span><span class="stat-val">${fmtBalance(user.total_won)}</span></div>
              <div class="stat-row">
                <span class="stat-label">Profit net</span>
                <span class="stat-val ${netProfit >= 0 ? 'green' : 'red'}">${sign}${fmtBalance(netProfit)}</span>
              </div>
              <div class="stat-row"><span class="stat-label">Inscrit le</span><span class="stat-val text2">${joined}</span></div>
            </div>
          </div>
        </div>
        <div class="profile-card">
          <div style="font-family:'Rajdhani',sans-serif;font-size:18px;font-weight:600;margin-bottom:14px">
            📋 Historique des 50 dernières parties
          </div>
          ${txRows}
        </div>
      </div>`;

    updateBalanceDisplay(user.balance);
  } catch(e) {
    root.innerHTML = `<div style="padding:40px;text-align:center;color:var(--red)">Erreur: ${e.message}</div>`;
  }
};
