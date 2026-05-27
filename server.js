
const express          = require('express');
const mongoose         = require('mongoose');
const path             = require('path');
const dotenv           = require('dotenv');
const helmet           = require('helmet');
const session          = require('express-session');
const volunteerRoutes  = require('./routes/volunteerRoutes');
const adminRoutes      = require('./routes/adminRoutes');
const donationRoutes   = require('./routes/donationRoutes');
const donationCtrl     = require('./controllers/donationController');
const { verifyEmailConnection } = require('./utils/mailer');

dotenv.config();
app.set('trust proxy', 1);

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

// ─── Security Headers (Helmet) ───────────────────────────────
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", 'https:', "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:'],
        frameSrc: ["'self'", 'https://www.youtube-nocookie.com'],
        childSrc: ["'self'", 'https://www.youtube-nocookie.com'],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'"],
      },
    },
  })
);

// ─── IMPORTANT: Webhook raw body must come BEFORE express.json() ───
// The donation router handles /donate/webhook with its own raw parser.
// Mount donation routes first so the raw middleware applies correctly.
app.use('/donate/webhook',
  express.raw({ type: 'application/json' })
);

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

// ─── MongoDB ──────────────────────────────────────────────────
mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('✅ MongoDB connected'))
  .catch(err => {
    console.error('❌ MongoDB error:', err);
    process.exit(1);
  });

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
