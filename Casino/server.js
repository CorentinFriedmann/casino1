const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cookieParser = require('cookie-parser');
const path = require('path');
const os = require('os');

const db = require('./src/database');
const authRoutes = require('./src/routes/auth');
const userRoutes = require('./src/routes/user');
const { verifyToken } = require('./src/middleware/auth');
const setupBlackjack = require('./src/games/blackjack');
const setupRoulette = require('./src/games/roulette');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

app.use(express.json());
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));

app.use('/api/auth', authRoutes);
app.use('/api/user', verifyToken, userRoutes);

// Jeux solo via REST
app.post('/api/games/mines', verifyToken, require('./src/games/mines'));
app.post('/api/games/slots', verifyToken, require('./src/games/slots'));
app.post('/api/games/plinko', verifyToken, require('./src/games/plinko'));
app.post('/api/games/dice', verifyToken, require('./src/games/dice'));

// Jeux multijoueur via Socket.io
const bjIO = io.of('/blackjack');
const rlIO = io.of('/roulette');

// Authentification socket
const jwt = require('jsonwebtoken');
const JWT_SECRET = process.env.JWT_SECRET || 'casino-secret-key-change-in-prod';

function socketAuth(socket, next) {
  try {
    const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.split(' ')[1];
    if (!token) return next(new Error('Non authentifié'));
    const payload = jwt.verify(token, JWT_SECRET);
    const user = db.prepare('SELECT id, username, balance FROM users WHERE id = ?').get(payload.userId);
    if (!user) return next(new Error('Utilisateur introuvable'));
    socket.user = user;
    next();
  } catch { next(new Error('Token invalide')); }
}

bjIO.use(socketAuth);
rlIO.use(socketAuth);

setupBlackjack(bjIO, db);
setupRoulette(rlIO, db);

// SPA fallback
app.get('*', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));

const PORT = process.env.PORT || 3000;
server.listen(PORT, '0.0.0.0', () => {
  const ifaces = os.networkInterfaces();
  let localIP = 'localhost';
  for (const iface of Object.values(ifaces)) {
    for (const addr of iface) {
      if (addr.family === 'IPv4' && !addr.internal) { localIP = addr.address; break; }
    }
  }
  console.log('\n╔══════════════════════════════════════════╗');
  console.log('║         🎰  CASINO VIRTUEL  🎰            ║');
  console.log('╠══════════════════════════════════════════╣');
  console.log(`║  Local :  http://localhost:${PORT}            ║`);
  console.log(`║  Réseau : http://${localIP}:${PORT}        ║`);
  console.log('╚══════════════════════════════════════════╝\n');
});
