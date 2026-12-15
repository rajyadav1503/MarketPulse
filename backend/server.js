require('dotenv').config();
const http = require('http');
const { Server } = require('socket.io');
const app = require('./app');
const { connectDB } = require('./config/db');
const { setIO } = require('./services/notificationService');
const User = require('./models/User');

const PORT = process.env.PORT || 3000;

async function start() {
  await connectDB();

  if ((await User.countDocuments()) === 0) {
    console.log('[seed] Empty database detected, loading demo data...');
    await require('./scripts/seed')();
  }

  const server = http.createServer(app);
  const io = new Server(server, { cors: { origin: '*', methods: ['GET', 'POST'] } });
  setIO(io);

  io.on('connection', (socket) => {
    socket.on('auth', ({ userId }) => {
      if (userId) socket.join(`user:${userId}`);
    });
    socket.emit('connected', { message: 'Real-time notifications connected' });
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`[server] MarketPulse API + app running on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('[server] Failed to start', err);
  process.exit(1);
});
