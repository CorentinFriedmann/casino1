function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

const NUMBERS = Array.from({ length: 37 }, (_, i) => i); // 0-36
const RED = new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]);

function getColor(n) {
  if (n === 0) return 'green';
  return RED.has(n) ? 'red' : 'black';
}

function evalBet(type, value, result) {
  switch (type) {
    case 'number': return value === result ? 35 : -1;
    case 'red': return getColor(result) === 'red' ? 1 : -1;
    case 'black': return getColor(result) === 'black' ? 1 : -1;
    case 'even': return result !== 0 && result % 2 === 0 ? 1 : -1;
    case 'odd': return result !== 0 && result % 2 !== 0 ? 1 : -1;
    case 'low': return result >= 1 && result <= 18 ? 1 : -1;
    case 'high': return result >= 19 && result <= 36 ? 1 : -1;
    case 'dozen1': return result >= 1 && result <= 12 ? 2 : -1;
    case 'dozen2': return result >= 13 && result <= 24 ? 2 : -1;
    case 'dozen3': return result >= 25 && result <= 36 ? 2 : -1;
    default: return -1;
  }
}

module.exports = function setupRoulette(io, db) {
  const debit = db.prepare('UPDATE users SET balance = balance - ?, total_wagered = total_wagered + ? WHERE id = ? AND balance >= ?');
  const credit = db.prepare('UPDATE users SET balance = balance + ?, total_won = total_won + ? WHERE id = ?');
  const logTx = db.prepare('INSERT INTO transactions (user_id, game, bet, payout, profit) VALUES (?, ?, ?, ?, ?)');

  let state = {
    phase: 'betting', // betting | spinning | results
    players: {},
    result: null,
    history: [],
    betEndAt: Date.now() + 15000,
    timer: null,
  };

  function broadcast(extra = {}) {
    io.emit('state', {
      phase: state.phase,
      result: state.result,
      history: state.history.slice(-10),
      betEndAt: state.betEndAt,
      players: Object.values(state.players).map(p => ({
        id: p.id, username: p.username, balance: p.balance,
        bets: p.bets, lastProfit: p.lastProfit,
      })),
      ...extra,
    });
  }

  function startRound() {
    state.phase = 'betting';
    state.result = null;
    state.betEndAt = Date.now() + 15000;
    for (const p of Object.values(state.players)) {
      p.bets = [];
      p.lastProfit = null;
      const row = db.prepare('SELECT balance FROM users WHERE id = ?').get(p.id);
      if (row) p.balance = row.balance;
    }
    broadcast({ msg: 'Faites vos jeux ! (15s)' });
    clearTimeout(state.timer);
    state.timer = setTimeout(spin, 15000);
  }

  async function spin() {
    state.phase = 'spinning';
    broadcast({ msg: 'Rien ne va plus !' });
    await sleep(4000);
    state.result = NUMBERS[Math.floor(Math.random() * NUMBERS.length)];
    state.history.push(state.result);
    resolve();
  }

  function resolve() {
    state.phase = 'results';
    const n = state.result;
    const msgs = [];

    for (const p of Object.values(state.players)) {
      let totalBet = 0, totalProfit = 0;
      for (const b of p.bets) {
        const mult = evalBet(b.type, b.value, n);
        const profit = Math.round(b.amount * mult);
        totalProfit += profit;
        totalBet += b.amount;
        if (profit > 0) credit.run(b.amount + profit, profit, p.id);
        else if (profit === 0) credit.run(b.amount, 0, p.id);
      }
      p.lastProfit = totalProfit;
      const row = db.prepare('SELECT balance FROM users WHERE id = ?').get(p.id);
      p.balance = row?.balance || p.balance;
      if (totalBet > 0) {
        logTx.run(p.id, 'roulette', totalBet, totalBet + totalProfit, totalProfit);
        const sign = totalProfit >= 0 ? '+' : '';
        msgs.push(`${p.username}: ${sign}${totalProfit}€`);
      }
    }

    broadcast({ msg: `Numéro ${n} (${getColor(n)}) | ${msgs.join(' | ')}` });
    setTimeout(startRound, 6000);
  }

  io.on('connection', socket => {
    const u = socket.user;
    state.players[u.id] = {
      id: u.id, username: u.username, balance: u.balance,
      bets: [], lastProfit: null,
    };
    socket.emit('joined');
    broadcast({ msg: `${u.username} a rejoint !` });

    socket.on('bet', ({ type, value, amount }) => {
      const p = state.players[u.id];
      if (!p || state.phase !== 'betting') return;
      const amt = Math.floor(amount);
      if (amt < 1 || amt > p.balance) return;
      const totalBets = p.bets.reduce((s, b) => s + b.amount, 0);
      if (totalBets + amt > p.balance) return socket.emit('error', { msg: 'Solde insuffisant' });
      const r = debit.run(amt, amt, u.id, amt);
      if (!r.changes) return socket.emit('error', { msg: 'Solde insuffisant' });
      p.balance -= amt;
      p.bets.push({ type, value, amount: amt });
      broadcast();
    });

    socket.on('clear_bets', () => {
      const p = state.players[u.id];
      if (!p || state.phase !== 'betting') return;
      const total = p.bets.reduce((s, b) => s + b.amount, 0);
      if (total > 0) {
        credit.run(total, 0, u.id);
        p.balance += total;
      }
      p.bets = [];
      broadcast();
    });

    socket.on('disconnect', () => {
      delete state.players[u.id];
      broadcast();
    });
  });

  startRound();
};
