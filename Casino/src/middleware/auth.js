const jwt = require('jsonwebtoken');
const JWT_SECRET = process.env.JWT_SECRET || 'casino-secret-key-change-in-prod';

function verifyToken(req, res, next) {
  const auth = req.headers.authorization;
  const token = auth?.startsWith('Bearer ') ? auth.slice(7) : req.cookies?.token;
  if (!token) return res.status(401).json({ error: 'Non authentifié' });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Token invalide ou expiré' });
  }
}

module.exports = { verifyToken, JWT_SECRET };
