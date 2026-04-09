# 🎰 VegasX — Casino Virtuel Multijoueur

Site de casino style Stake avec 6 jeux, comptes persistants et multijoueur en réseau local.

## Prérequis

**Node.js 18+** → https://nodejs.org

## Lancement

### Windows
Double-clique sur `start.bat`

### Mac / Linux
```bash
chmod +x start.sh && ./start.sh
```

### Manuel
```bash
npm install
node server.js
```

Le serveur affiche :
```
Local :  http://localhost:3000
Réseau : http://192.168.x.x:3000  ← partage ça à tes amis
```

---

## Jeux

| Jeu | Type | Description |
|-----|------|-------------|
| ♠ Blackjack | Multijoueur | Jusqu'à 6 joueurs, Split, Double, Blackjack ×1.5 |
| ⚫ Roulette | Multijoueur | Européenne, tous les paris (plein ×35, rouge/noir, douzaines...) |
| 💣 Mines | Solo | 1-24 mines, cashout à tout moment, multiplicateurs progressifs |
| 🎰 Slots | Solo | 3 rouleaux, 7 symboles, joker wildcard, jackpot ×50 |
| ⬇ Plinko | Solo | 16 rangées, 3 niveaux de risque, animation canvas |
| 🎲 Dice | Solo | Over/Under, cible 2-98, multiplicateur auto-calculé |

## Comptes

- Inscription avec email + mot de passe
- **10 000 € virtuels** à l'inscription
- Solde persistant entre sessions (SQLite)
- Historique des 50 dernières parties
- Classement global

## Configuration

Tout est dans `server.js` et les fichiers `src/games/` :

```js
// server.js
const PORT = 3000;  // Changer le port si besoin

// src/games/blackjack.js
const MAX = 6;           // Max joueurs par table
const BET_TIME = 20000;  // Durée de mise (ms)
const ACT_TIME = 30000;  // Temps par action (ms)

// src/database.js
balance REAL NOT NULL DEFAULT 10000  // Solde de départ
```

## Structure

```
casino/
├── server.js              # Serveur principal
├── src/
│   ├── database.js        # SQLite
│   ├── middleware/auth.js # JWT
│   ├── routes/auth.js     # Inscription/connexion
│   ├── routes/user.js     # Profil, historique, classement
│   └── games/             # Moteurs de jeu
│       ├── blackjack.js   # Socket.io multijoueur
│       ├── roulette.js    # Socket.io multijoueur
│       ├── mines.js       # REST solo
│       ├── slots.js       # REST solo
│       ├── plinko.js      # REST solo
│       └── dice.js        # REST solo
└── public/
    ├── index.html         # SPA
    ├── css/main.css       # Style complet
    └── js/
        ├── app.js         # Core + routing
        └── games/         # Clients JS des jeux
```
