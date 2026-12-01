require('dotenv').config();
const http = require('http');
const jwt = require('jsonwebtoken');
const { Server } = require('socket.io');
const app = require('./src/app');
const { testConnection } = require('./src/config/db');
const { corsOptions } = require('./src/config/cors');
const { ensureAdmin } = require('./src/utils/bootstrap');
const { loadUser } = require('./src/middleware/auth');
const { setIo } = require('./src/utils/notify');

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 16) {
  console.error('[Config] JWT_SECRET is missing or too short (use at least 16 random characters).');
  process.exit(1);
}

const PORT = process.env.PORT || 5000;
const server = http.createServer(app);

const io = new Server(server, { cors: corsOptions() });
io.use(async (socket, next) => {
  try {
    const { user_id } = jwt.verify(socket.handshake.auth?.token, process.env.JWT_SECRET);
    const user = await loadUser(user_id);
    if (!user?.is_active || user.must_change_password) return next(new Error('unauthorized'));
    socket.userId = user.user_id;
    next();
  } catch {
    next(new Error('unauthorized'));
  }
});
io.on('connection', (socket) => socket.join(`user:${socket.userId}`));
setIo(io);

(async () => {
  await testConnection();
  try {
    await ensureAdmin();
  } catch (err) {
    if (err.code === 'ER_NO_SUCH_TABLE') {
      console.error(
        '\n[Startup] The database connected, but its tables are missing.\n' +
        '          Run database/schema.sql against this database before starting the server.\n' +
        `          (missing table reported: ${err.sqlMessage})\n`
      );
    } else {
      console.error('[Startup] Failed to prepare the first admin account:', err.message);
    }
    process.exit(1);
  }
  server.listen(PORT, '0.0.0.0', () => console.log(`[Server] SK Management System API running on port ${PORT}`));
})();
