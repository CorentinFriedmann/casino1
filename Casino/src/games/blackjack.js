const SUITS = ['♠','♥','♦','♣'];
const VALUES = ['A','2','3','4','5','6','7','8','9','10','J','Q','K'];

function buildDeck() {
  const d = [];
  for (const s of SUITS) for (const v of VALUES) d.push({ s, v });
  for (let i = d.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [d[i], d[j]] = [d[j], d[i]];
  }
  return d;
}

function total(cards) {
  let t = 0, aces = 0;
  for (const c of cards) {
    if (c.v === 'A') { aces++; t += 11; }
    else if (['J','Q','K'].includes(c.v)) t += 10;
    else t += parseInt(c.v);
  }
  while (t > 21 && aces--) t -= 10;
  return t;
}

function isBust(cards) { return total(cards) > 21; }
function isBJ(cards) { return cards.length === 2 && total(cards) === 21; }
function canSplit(cards) { 
  if (cards.length !== 2) return false;
  const v1 = ['J','Q','K'].includes(cards[0].v) ? '10' : cards[0].v;
  const v2 = ['J','Q','K'].includes(cards[1].v) ? '10' : cards[1].v;
  return v1 === v2;
}

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

const MAX = 6, BET_TIME = 20000, ACT_TIME = 30000;

module.exports = function setupBlackjack(io, db) {
  const debit = db.prepare('UPDATE users SET balance = balance - ?, total_wagered = total_wagered + ? WHERE id = ? AND balance >= ?');
  const credit = db.prepare('UPDATE users SET balance = balance + ?, total_won = total_won + ? WHERE id = ?');
  const logTx = db.prepare('INSERT INTO transactions (user_id, game, bet, payout, profit) VALUES (?, ?, ?, ?, ?)');

  let state = {
    phase: 'waiting',
    players: {},
    deck: [],
    dealerCards: [],
    round: 0,
    actionOrder: [],
    turnIdx: 0,
    betTimer: null,
    actTimer: null,
  };

  function broadcast(extra = {}) {
    const showDealer = !['betting','playing'].includes(state.phase);
    io.emit('state', {
      phase: state.phase,
      round: state.round,
      currentTurn: state.actionOrder[state.turnIdx] || null,
      dealerCards: showDealer ? state.dealerCards : (state.dealerCards.length ? [state.dealerCards[0], { hidden: true }] : []),
      dealerTotal: showDealer && state.dealerCards.length ? total(state.dealerCards) : null,
      players: Object.values(state.players).map(p => ({
        id: p.id, username: p.username, balance: p.balance,
        bet: p.bet, cards: p.cards, splitCards: p.splitCards,
        splitBet: p.splitBet, status: p.status,
        splitStatus: p.splitStatus, isReady: p.isReady,
        lastProfit: p.lastProfit,
      })),
      ...extra,
    });
  }

  function clearTimers() {
    clearTimeout(state.betTimer);
    clearTimeout(state.actTimer);
  }

  function startBetting() {
    clearTimers();
    state.phase = 'betting';
    state.round++;
    state.deck = buildDeck();
    state.dealerCards = [];
    for (const p of Object.values(state.players)) {
      p.cards = []; p.splitCards = null;
      p.bet = 0; p.splitBet = 0;
      p.status = 'betting'; p.splitStatus = null;
      p.isReady = false; p.lastProfit = null;
      // Rafraîchir le solde depuis la DB
      const row = db.prepare('SELECT balance FROM users WHERE id = ?').get(p.id);
      if (row) p.balance = row.balance;
    }
    broadcast({ msg: `Manche ${state.round} — Placez vos mises ! (20s)` });
    state.betTimer = setTimeout(() => {
      for (const p of Object.values(state.players)) {
        if (p.bet === 0) {
          if (p.balance >= 10) {
            const r = debit.run(10, 10, p.id, 10);
            if (r.changes) { p.bet = 10; p.balance -= 10; }
            else p.status = 'sitout';
          } else p.status = 'sitout';
        }
      }
      deal();
    }, BET_TIME);
  }

  function allReady() {
    return Object.values(state.players).every(p => p.bet > 0 || p.status === 'sitout');
  }

  function deal() {
    clearTimers();
    state.phase = 'playing';
    const active = Object.values(state.players).filter(p => p.status !== 'sitout');
    for (const p of active) {
      p.cards.push(state.deck.pop(), state.deck.pop());
      p.status = isBJ(p.cards) ? 'blackjack' : 'waiting';
    }
    state.dealerCards.push(state.deck.pop(), state.deck.pop());

    // Build action order: each player may have a main hand + split hand (key = id+'_split')
    state.actionOrder = [];
    for (const p of active) {
      if (p.status === 'waiting') state.actionOrder.push(p.id.toString());
    }
    state.turnIdx = 0;
    broadcast({ msg: 'Cartes distribuées !' });
    if (state.actionOrder.length === 0) runDealer();
    else nextTurn();
  }

  function nextTurn() {
    if (state.turnIdx >= state.actionOrder.length) { runDealer(); return; }
    const key = state.actionOrder[state.turnIdx];
    const isSplit = key.endsWith('_split');
    const pid = isSplit ? key.replace('_split','') : key;
    const p = state.players[pid];
    if (!p) { state.turnIdx++; nextTurn(); return; }

    if (isSplit) p.splitStatus = 'playing';
    else p.status = 'playing';

    broadcast({ msg: `Tour de ${p.username}${isSplit ? ' (main splitée)' : ''}` });
    clearTimeout(state.actTimer);
    state.actTimer = setTimeout(() => {
      if (isSplit) { if (p.splitStatus === 'playing') p.splitStatus = 'stand'; }
      else { if (p.status === 'playing') p.status = 'stand'; }
      state.turnIdx++; nextTurn();
    }, ACT_TIME);
  }

  async function runDealer() {
    clearTimers();
    state.phase = 'dealer';
    broadcast({ msg: 'Le croupier joue...' });
    await sleep(800);
    while (total(state.dealerCards) < 17) {
      state.dealerCards.push(state.deck.pop());
      broadcast();
      await sleep(700);
    }
    resolve();
  }

  function resolveHand(cards, bet, pBJ, dScore, dBust, dBJ) {
    const pScore = total(cards);
    const bust = isBust(cards);
    let profit = 0, result = '';
    if (bust) { profit = -bet; result = 'lose'; }
    else if (pBJ && !dBJ) { profit = Math.floor(bet * 1.5); result = 'blackjack'; }
    else if (dBust || (!dBJ && pScore > dScore)) { profit = bet; result = 'win'; }
    else if (pScore === dScore && !dBJ) { profit = 0; result = 'push'; }
    else { profit = -bet; result = 'lose'; }
    return { profit, result };
  }

  function resolve() {
    state.phase = 'results';
    const dScore = total(state.dealerCards);
    const dBust = dScore > 21;
    const dBJ = isBJ(state.dealerCards);
    const msgs = [];

    for (const p of Object.values(state.players)) {
      if (p.status === 'sitout') continue;
      const pBJ = p.status === 'blackjack';
      const { profit: p1, result: r1 } = resolveHand(p.cards, p.bet, pBJ, dScore, dBust, dBJ);

      let totalProfit = p1;
      p.status = r1;

      // Split hand
      if (p.splitCards) {
        const { profit: p2, result: r2 } = resolveHand(p.splitCards, p.splitBet, false, dScore, dBust, dBJ);
        p.splitStatus = r2;
        totalProfit += p2;
        if (p2 > 0) credit.run(p.splitBet + p2, p2, p.id);
        else if (p2 === 0) credit.run(p.splitBet, 0, p.id);
      }

      // Payout main hand
      if (p1 > 0) credit.run(p.bet + p1, p1, p.id);
      else if (p1 === 0) credit.run(p.bet, 0, p.id);

      // Refresh balance
      const row = db.prepare('SELECT balance FROM users WHERE id = ?').get(p.id);
      p.balance = row?.balance || p.balance;
      p.lastProfit = totalProfit;

      logTx.run(p.id, 'blackjack', p.bet + p.splitBet, p.bet + p.splitBet + totalProfit, totalProfit);
      const sign = totalProfit >= 0 ? '+' : '';
      msgs.push(`${p.username}: ${sign}${totalProfit}€`);
    }

    broadcast({ msg: msgs.join(' | ') || 'Résultats !' });
    setTimeout(() => {
      if (Object.keys(state.players).length >= 1) startBetting();
      else state.phase = 'waiting';
    }, 8000);
  }

  io.on('connection', socket => {
    const u = socket.user;

    if (Object.keys(state.players).length >= MAX) {
      socket.emit('error', { msg: 'Salon plein (max 6)' });
      socket.disconnect();
      return;
    }

    state.players[u.id] = {
      id: u.id, username: u.username, balance: u.balance,
      bet: 0, splitBet: 0, cards: [], splitCards: null,
      status: 'waiting', splitStatus: null, isReady: false, lastProfit: null,
    };

    socket.emit('joined');
    broadcast({ msg: `${u.username} a rejoint la table !` });

    if (state.phase === 'waiting') {
      setTimeout(() => {
        if (state.phase === 'waiting' && Object.keys(state.players).length >= 1) startBetting();
      }, 3000);
    }

    socket.on('bet', ({ amount }) => {
      const p = state.players[u.id];
      if (!p || state.phase !== 'betting' || p.isReady) return;
      const bet = Math.floor(amount);
      if (bet < 5 || bet > p.balance) return;
      const r = debit.run(bet, bet, u.id, bet);
      if (!r.changes) return socket.emit('error', { msg: 'Solde insuffisant' });
      p.bet = bet; p.balance -= bet; p.isReady = true;
      broadcast({ msg: `${u.username} mise ${bet}€` });
      if (allReady()) { clearTimeout(state.betTimer); setTimeout(deal, 1000); }
    });

    socket.on('chat', ({ msg }) => {
      if (!msg || typeof msg !== 'string') return;
      const clean = msg.trim().slice(0, 120);
      if (!clean) return;
      io.emit('chat', { username: u.username, msg: clean });
    });

    socket.on('action', ({ type }) => {
      const p = state.players[u.id];
      if (!p || state.phase !== 'playing') return;
      const key = state.actionOrder[state.turnIdx];
      const isSplit = key?.endsWith('_split');
      const pid = isSplit ? key?.replace('_split','') : key;
      if (pid !== u.id.toString()) return;

      const cards = isSplit ? p.splitCards : p.cards;
      const setStatus = s => { if (isSplit) p.splitStatus = s; else p.status = s; };
      clearTimeout(state.actTimer);

      if (type === 'hit') {
        cards.push(state.deck.pop());
        if (isBust(cards)) {
          setStatus('bust');
          broadcast({ msg: `${u.username} bust !` });
          state.turnIdx++; nextTurn();
        } else if (total(cards) === 21) {
          setStatus('stand'); broadcast(); state.turnIdx++; nextTurn();
        } else {
          broadcast();
          state.actTimer = setTimeout(() => { setStatus('stand'); state.turnIdx++; nextTurn(); }, ACT_TIME);
        }

      } else if (type === 'stand') {
        setStatus('stand');
        broadcast({ msg: `${u.username} reste.` });
        state.turnIdx++; nextTurn();

      } else if (type === 'double') {
        if (cards.length !== 2 || p.balance < (isSplit ? p.splitBet : p.bet)) return;
        const extraBet = isSplit ? p.splitBet : p.bet;
        const r = debit.run(extraBet, extraBet, u.id, extraBet);
        if (!r.changes) return;
        p.balance -= extraBet;
        if (isSplit) p.splitBet *= 2; else p.bet *= 2;
        cards.push(state.deck.pop());
        setStatus(isBust(cards) ? 'bust' : 'stand');
        broadcast({ msg: `${u.username} double !` });
        state.turnIdx++; nextTurn();

      } else if (type === 'split') {
        if (!canSplit(p.cards) || p.splitCards || p.balance < p.bet || isSplit) return;
        const r = debit.run(p.bet, p.bet, u.id, p.bet);
        if (!r.changes) return;
        p.balance -= p.bet;
        p.splitBet = p.bet;
        p.splitCards = [p.cards.pop()];
        p.cards.push(state.deck.pop());
        p.splitCards.push(state.deck.pop());
        // Insérer la main splitée dans l'ordre juste après
        state.actionOrder.splice(state.turnIdx + 1, 0, u.id + '_split');
        broadcast({ msg: `${u.username} splitte !` });
        state.actTimer = setTimeout(() => { p.status = 'stand'; state.turnIdx++; nextTurn(); }, ACT_TIME);
      }
    });

    socket.on('disconnect', () => {
      const p = state.players[u.id];
      if (!p) return;
      broadcast({ msg: `${u.username} a quitté.` });
      delete state.players[u.id];
      state.actionOrder = state.actionOrder.filter(k => !k.startsWith(u.id.toString()));
      if (state.phase === 'playing' && state.turnIdx >= state.actionOrder.length) {
        clearTimeout(state.actTimer); runDealer();
      }
      if (Object.keys(state.players).length === 0) { clearTimers(); state.phase = 'waiting'; }
    });
  });
};
