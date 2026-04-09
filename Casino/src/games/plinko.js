const db = require('../database');
const debit = db.prepare('UPDATE users SET balance = balance - ?, total_wagered = total_wagered + ? WHERE id = ? AND balance >= ?');
const credit = db.prepare('UPDATE users SET balance = balance + ?, total_won = total_won + ? WHERE id = ?');
const logTx = db.prepare('INSERT INTO transactions (user_id, game, bet, payout, profit) VALUES (?, ?, ?, ?, ?)');

// Multiplicateurs Plinko selon risque et position (16 rangées → 17 cases)
const MULTIPLIERS = {
  low:    [0.5,0.7,1.0,1.3,1.0,0.7,0.5,0.4,0.5,0.7,1.0,1.3,1.0,0.7,0.5,0.7,0.5],
  medium: [0.3,0.5,1.0,2.0,0.5,0.3,0.3,0.2,0.3,0.3,0.5,2.0,1.0,0.5,0.3,0.5,0.3],
  high:   [0.2,0.3,0.5,5.0,0.2,0.1,0.1,0.1,0.1,0.1,0.2,5.0,0.5,0.3,0.2,0.3,0.2],
};

function simulatePlinko(rows = 16) {
  let pos = 0;
  const path = [0];
  for (let i = 0; i < rows; i++) {
    pos += Math.random() < 0.5 ? 0 : 1;
    path.push(pos);
  }
  return { slot: pos, path };
}

module.exports = async function(req, res) {
  const userId = req.user.userId;
  const betAmt = Math.floor(Number(req.body.bet));
  const risk = ['low','medium','high'].includes(req.body.risk) ? req.body.risk : 'medium';
  if (betAmt < 1) return res.status(400).json({ error: 'Mise invalide' });

  const r = debit.run(betAmt, betAmt, userId, betAmt);
  if (!r.changes) return res.status(400).json({ error: 'Solde insuffisant' });

  const { slot, path } = simulatePlinko(16);
  const mult = MULTIPLIERS[risk][slot] || 0;
  const payout = Math.floor(betAmt * mult);
  const profit = payout - betAmt;

  if (payout > 0) credit.run(payout, Math.max(0, profit), userId);
  logTx.run(userId, 'plinko', betAmt, payout, profit);

  const row = db.prepare('SELECT balance FROM users WHERE id = ?').get(userId);
  res.json({ slot, path, mult, payout, profit, balance: row.balance, multipliers: MULTIPLIERS[risk] });
};
