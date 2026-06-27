
const express          = require('express');
const mongoose         = require('mongoose');
const path             = require('path');
const fs               = require('fs');
const dotenv           = require('dotenv');
dotenv.config();  // ← MUST run before any module that reads process.env

// ─── Ensure uploads directory exists (Multer needs it) ───────
const uploadsDir = path.join(__dirname, 'public', 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
  console.log('📁 Created public/uploads/ directory');
}

const helmet           = require('helmet');
const session          = require('express-session');
const volunteerRoutes  = require('./routes/volunteerRoutes');
const adminRoutes      = require('./routes/adminRoutes');
const donationRoutes   = require('./routes/donationRoutes');
const donationCtrl     = require('./controllers/donationController');
const { verifyEmailConnection } = require('./utils/mailer');

// ─── Startup Validation ──────────────────────────────────────
// Crash early if required env vars are missing — don't run half-configured.
const REQUIRED_ENV = ['MONGODB_URI', 'SESSION_SECRET', 'ADMIN_PASSWORD'];
const missing = REQUIRED_ENV.filter(key => !process.env[key]);
if (missing.length) {
  console.error('❌ Missing required environment variables:', missing.join(', '));
  console.error('   Copy .env.example to .env and fill in all values.');
  process.exit(1);
}

const app  = express();
const PORT = process.env.PORT || 3000;

app.set('trust proxy', 1);
// ─── Security Headers (Helmet) ───────────────────────────────
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc:  ["'self'", "'unsafe-inline'", "'unsafe-eval'", "https://checkout.razorpay.com", "https://cdn.jsdelivr.net", "https://cdn.razorpay.com", "https://*.razorpay.com"],
        scriptSrcAttr: ["'unsafe-inline'"],
        styleSrc:   ["'self'", "https:", "'unsafe-inline'"],
        fontSrc:    ["'self'", "https://cdn.jsdelivr.net", "https://fonts.gstatic.com", "https://*.razorpay.com", "data:"],
        imgSrc:     ["'self'", "data:", "https:", "blob:"],
        frameSrc:   ["'self'", "https://www.youtube-nocookie.com", "https://*.razorpay.com", "https://checkout.razorpay.com", "https://api.razorpay.com"],
        childSrc:   ["'self'", "https://*.razorpay.com", "https://checkout.razorpay.com", "blob:"],
        workerSrc:  ["'self'", "blob:"],
        connectSrc: ["'self'", "https://cdn.jsdelivr.net", "https://*.razorpay.com", "https://api.razorpay.com", "https://lumberjack.razorpay.com", "https://lumberjack-cx.razorpay.com", "https://api.qrserver.com", "wss://*.razorpay.com"],
        objectSrc:  ["'none'"],
        baseUri:    ["'self'"],
        formAction: ["'self'", "https://*.razorpay.com"],
      },
    },
  })
);

// ─── NOTE: Webhook raw body parsing ───────────────────────────
// The donation router at /donate/webhook handles its own raw body
// parsing via express.raw() in donationRoutes.js.
// Do NOT add another express.raw() here — it would consume the body
// before the route handler can process it.

// ─── Regular Middleware ────────────────────────────────────────
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(path.join(__dirname, 'public/uploads')));

// ─── Session (replaces cookie-parser auth) ────────────────────
app.use(session({
  secret:            process.env.SESSION_SECRET,
  resave:            false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure:   process.env.NODE_ENV === 'production',
    maxAge:   3600000   // 1 hour
  }
}));

// ─── View Engine ──────────────────────────────────────────────
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// ─── MongoDB ──────────────────────────────────────────────
mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('✅ MongoDB connected'))
  .catch(err => {
    console.error('❌ MongoDB initial connection error:', err.message);
    console.error('   The server will keep running and retry automatically.');
    console.error('   Donations will fail until MongoDB is reachable.');
  });

// Log reconnection events
mongoose.connection.on('connected', () => console.log('✅ MongoDB reconnected'));
mongoose.connection.on('error', err => console.error('❌ MongoDB error:', err.message));

verifyEmailConnection();

// ─── Routes ──────────────────────────────────────────────────
app.use('/volunteer', volunteerRoutes);
app.use('/admin',     adminRoutes);
app.use('/donate',    donationRoutes);

// ─── Home Route ───────────────────────────────────────────────
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ─── Start Server ─────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
  console.log(`📋 Admin panel at  http://localhost:${PORT}/admin`);
  console.log(`💚 Donate page at  http://localhost:${PORT}/donate`);
});
