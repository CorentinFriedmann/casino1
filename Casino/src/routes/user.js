const router = require('express').Router();
const db = require('../database');

router.get('/me', (req, res) => {
  const user = db.prepare('SELECT id, username, email, balance, total_wagered, total_won, created_at FROM users WHERE id = ?').get(req.user.userId);
  if (!user) return res.status(404).json({ error: 'Utilisateur introuvable' });
  res.json(user);
});

router.get('/history', (req, res) => {
  const rows = db.prepare(
    'SELECT game, bet, payout, profit, created_at FROM transactions WHERE user_id = ? ORDER BY created_at DESC LIMIT 50'
  ).all(req.user.userId);
  res.json(rows);
});

router.get('/leaderboard', (req, res) => {
  const rows = db.prepare(
    'SELECT username, balance, total_won FROM users ORDER BY balance DESC LIMIT 20'
  ).all();
  res.json(rows);
});

module.exports = router;
