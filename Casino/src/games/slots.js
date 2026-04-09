const db = require('../database');
const debit = db.prepare('UPDATE users SET balance = balance - ?, total_wagered = total_wagered + ? WHERE id = ? AND balance >= ?');
const credit = db.prepare('UPDATE users SET balance = balance + ?, total_won = total_won + ? WHERE id = ?');
const logTx = db.prepare('INSERT INTO transactions (user_id, game, bet, payout, profit) VALUES (?, ?, ?, ?, ?)');

const SYMBOLS = ['🍒','🍋','🍊','⭐','💎','7️⃣','🃏'];
const WEIGHTS = [30, 25, 20, 12, 7, 4, 2]; // probabilités relatives

function weightedRandom() {
  const total = WEIGHTS.reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (let i = 0; i < SYMBOLS.length; i++) {
    r -= WEIGHTS[i];
    if (r <= 0) return SYMBOLS[i];
  }
  return SYMBOLS[0];
}

function spin3() {
  return [weightedRandom(), weightedRandom(), weightedRandom()];
}

// Multiplicateurs pour 3 identiques
const TRIPLE_MULT = { '🍒':2,'🍋':3,'🍊':4,'⭐':8,'💎':15,'7️⃣':25,'🃏':50 };
// 2 identiques (sauf joker)
const DOUBLE_MULT = { '🍒':0.5,'🍋':0.5,'🍊':1,'⭐':2,'💎':3,'7️⃣':5,'🃏':10 };

function calcPayout(reels, bet) {
  const joker = '🃏';
  const nonJoker = reels.filter(s => s !== joker);
  const jokers = reels.filter(s => s === joker).length;

  if (jokers === 3) return { mult: TRIPLE_MULT[joker], label: 'JACKPOT JOKER!' };

  // Tous pareils (avec joker comme wildcard)
  const unique = new Set(nonJoker);
  if (unique.size === 1 || jokers >= 2) {
    const sym = nonJoker[0] || joker;
    const mult = TRIPLE_MULT[sym] * (jokers > 0 ? 1.5 : 1);
    return { mult, label: jokers > 0 ? 'WILD TRIPLE!' : 'TRIPLE!' };
  }

  // 2 identiques
  const counts = {};
  for (const s of reels) counts[s] = (counts[s] || 0) + 1;
  const pair = Object.entries(counts).find(([, c]) => c >= 2);
  if (pair || jokers === 1) {
    const sym = pair ? pair[0] : nonJoker[0];
    const mult = DOUBLE_MULT[sym] || 0;
    if (mult > 0) return { mult, label: jokers ? 'WILD PAIR!' : 'PAIR!' };
  }

  return { mult: 0, label: 'Perdu' };
}

module.exports = async function(req, res) {
  const userId = req.user.userId;
  const betAmt = Math.floor(Number(req.body.bet));
  if (betAmt < 1) return res.status(400).json({ error: 'Mise invalide' });

  const r = debit.run(betAmt, betAmt, userId, betAmt);
  if (!r.changes) return res.status(400).json({ error: 'Solde insuffisant' });

  const reels = spin3();
  const { mult, label } = calcPayout(reels, betAmt);
  const payout = Math.floor(betAmt * mult);
  const profit = payout - betAmt;

  if (payout > 0) credit.run(payout, Math.max(0, profit), userId);
  logTx.run(userId, 'slots', betAmt, payout, profit);

  const row = db.prepare('SELECT balance FROM users WHERE id = ?').get(userId);
  res.json({ reels, mult, label, payout, profit, balance: row.balance });
};
