const db = require('../database');
const debit = db.prepare('UPDATE users SET balance = balance - ?, total_wagered = total_wagered + ? WHERE id = ? AND balance >= ?');
const credit = db.prepare('UPDATE users SET balance = balance + ?, total_won = total_won + ? WHERE id = ?');
const logTx = db.prepare('INSERT INTO transactions (user_id, game, bet, payout, profit) VALUES (?, ?, ?, ?, ?)');

// Multiplicateurs selon nb mines et nb cases révélées
function calcMultiplier(totalSafe, revealed) {
  let mult = 1;
  const total = 25;
  for (let i = 0; i < revealed; i++) {
    mult *= (total - i) / (totalSafe - i);
  }
  return Math.max(1, parseFloat((mult * 0.97).toFixed(4))); // house edge 3%
}

const sessions = new Map(); // userId -> session

module.exports = async function(req, res) {
  const userId = req.user.userId;
  const { action, bet, mines, cell } = req.body;

  if (action === 'start') {
    const betAmt = Math.floor(Number(bet));
    const mineCount = Math.min(24, Math.max(1, parseInt(mines) || 5));
    if (betAmt < 1) return res.status(400).json({ error: 'Mise invalide' });

    const r = debit.run(betAmt, betAmt, userId, betAmt);
    if (!r.changes) return res.status(400).json({ error: 'Solde insuffisant' });

    // Place mines aléatoirement
    const positions = Array.from({ length: 25 }, (_, i) => i);
    for (let i = positions.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [positions[i], positions[j]] = [positions[j], positions[i]];
    }
    const mineSet = new Set(positions.slice(0, mineCount));

    sessions.set(userId, {
      bet: betAmt, mines: mineSet, mineCount,
      revealed: new Set(), alive: true,
    });

    const totalSafe = 25 - mineCount;
    res.json({ ok: true, mineCount, nextMult: calcMultiplier(totalSafe, 0) });

  } else if (action === 'reveal') {
    const s = sessions.get(userId);
    if (!s || !s.alive) return res.status(400).json({ error: 'Pas de partie en cours' });
    const idx = parseInt(cell);
    if (isNaN(idx) || idx < 0 || idx > 24) return res.status(400).json({ error: 'Case invalide' });
    if (s.revealed.has(idx)) return res.status(400).json({ error: 'Case déjà révélée' });

    s.revealed.add(idx);
    const totalSafe = 25 - s.mineCount;

    if (s.mines.has(idx)) {
      s.alive = false;
      sessions.delete(userId);
      logTx.run(userId, 'mines', s.bet, 0, -s.bet);
      return res.json({ hit: true, mines: [...s.mines], profit: -s.bet });
    }

    const mult = calcMultiplier(totalSafe, s.revealed.size);
    const potentialPayout = parseFloat((s.bet * mult).toFixed(2));

    res.json({
      hit: false, revealed: idx, multiplier: mult,
      potentialPayout, revealed: [...s.revealed],
      nextMult: s.revealed.size < totalSafe
        ? calcMultiplier(totalSafe, s.revealed.size + 1) : null,
    });

  } else if (action === 'cashout') {
    const s = sessions.get(userId);
    if (!s || !s.alive || s.revealed.size === 0) return res.status(400).json({ error: 'Rien à encaisser' });

    const totalSafe = 25 - s.mineCount;
    const mult = calcMultiplier(totalSafe, s.revealed.size);
    const payout = Math.floor(s.bet * mult);
    const profit = payout - s.bet;

    credit.run(payout, Math.max(0, profit), userId);
    logTx.run(userId, 'mines', s.bet, payout, profit);
    sessions.delete(userId);

    res.json({ ok: true, payout, profit, multiplier: mult, mines: [...s.mines] });
  } else {
    res.status(400).json({ error: 'Action inconnue' });
  }
};
