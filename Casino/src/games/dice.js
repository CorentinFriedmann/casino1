const db = require('../database');
const debit = db.prepare('UPDATE users SET balance = balance - ?, total_wagered = total_wagered + ? WHERE id = ? AND balance >= ?');
const credit = db.prepare('UPDATE users SET balance = balance + ?, total_won = total_won + ? WHERE id = ?');
const logTx = db.prepare('INSERT INTO transactions (user_id, game, bet, payout, profit) VALUES (?, ?, ?, ?, ?)');

module.exports = async function(req, res) {
  const userId = req.user.userId;
  const betAmt = Math.floor(Number(req.body.bet));
  const target = parseFloat(req.body.target);
  const over = req.body.over !== false && req.body.over !== 'false';

  if (betAmt < 1) return res.status(400).json({ error: 'Mise invalide' });
  if (isNaN(target) || target < 2 || target > 98) return res.status(400).json({ error: 'Cible invalide (2-98)' });

  const winChance = over ? (100 - target) / 100 : (target - 1) / 100;
  if (winChance < 0.01 || winChance > 0.98) return res.status(400).json({ error: 'Probabilité hors limites' });

  const mult = parseFloat(((0.99 / winChance)).toFixed(4)); // house edge 1%

  const r = debit.run(betAmt, betAmt, userId, betAmt);
  if (!r.changes) return res.status(400).json({ error: 'Solde insuffisant' });

  const roll = parseFloat((Math.random() * 100).toFixed(2));
  const win = over ? roll > target : roll < target;
  const payout = win ? Math.floor(betAmt * mult) : 0;
  const profit = payout - betAmt;

  if (payout > 0) credit.run(payout, Math.max(0, profit), userId);
  logTx.run(userId, 'dice', betAmt, payout, profit);

  const row = db.prepare('SELECT balance FROM users WHERE id = ?').get(userId);
  res.json({ roll, win, target, over, mult, payout, profit, balance: row.balance });
};
