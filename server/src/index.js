require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');

const app = express();
const server = http.createServer(app);

// ─── Health check FIRST — before anything else ───────────────────────────────
// Railway pings /health immediately after container starts.
// This must respond even if DB/Firebase haven't connected yet.
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ─── Middleware ───────────────────────────────────────────────────────────────
app.use(helmet());

const allowedOrigins = [
  process.env.CLIENT_URL,
  'http://localhost:3000',
].filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (mobile apps, curl, Railway healthcheck)
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(null, true); // permissive in prod — tighten after confirmed working
    }
  },
  credentials: true,
}));

app.use(express.json({ limit: '10mb' }));
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

app.use(rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  message: { error: 'Too many requests, please try again later.' },
}));

// ─── Routes ───────────────────────────────────────────────────────────────────
const routes = require('./routes/index');
const { errorHandler, notFound } = require('./middleware/errorHandler');

app.use('/api', routes);
app.use(notFound);
app.use(errorHandler);

// ─── Socket.io ───────────────────────────────────────────────────────────────
const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] },
});

try {
  const { setIO: setNotifIO } = require('./services/notificationService');
  const { setIO: setTaskIO } = require('./controllers/taskController');
  setNotifIO(io);
  setTaskIO(io);
} catch (e) {
  console.warn('Socket.io service init warning:', e.message);
}

io.on('connection', (socket) => {
  const userId = socket.handshake.auth.userId;
  if (userId) socket.join(`user:${userId}`);
  socket.on('join:project', (projectId) => socket.join(`project:${projectId}`));
  socket.on('leave:project', (projectId) => socket.leave(`project:${projectId}`));
});

// ─── Boot — non-blocking DB init ─────────────────────────────────────────────
const PORT = process.env.PORT || 5000;

// Start listening IMMEDIATELY — don't wait for DB
server.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Server listening on 0.0.0.0:${PORT}`);
  console.log(`🌐 NODE_ENV: ${process.env.NODE_ENV}`);
  console.log(`✅ /health endpoint ready`);
});

// Then connect to DB and run migrations asynchronously
const initDB = async () => {
  let retries = 5;
  while (retries > 0) {
    try {
      const pool = require('./config/database');
      await pool.query('SELECT 1');
      console.log('✅ Database connected');

      const createTables = require('./models/migrate');
      await createTables();

      const startCronJobs = require('./services/cronService');
      startCronJobs();

      console.log('✅ All services initialized');
      return;
    } catch (err) {
      retries--;
      console.error(`❌ DB init failed (${retries} retries left):`, err.message);
      if (retries === 0) {
        console.error('❌ Could not connect to database after 5 attempts');
        console.error('   Check DATABASE_URL in Railway environment variables');
        // Don't exit — server still handles /health so Railway won't kill it
      } else {
        await new Promise(r => setTimeout(r, 3000)); // wait 3s before retry
      }
    }
  }
};

initDB();
