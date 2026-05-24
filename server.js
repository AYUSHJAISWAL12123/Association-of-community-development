
const express          = require('express');
const mongoose         = require('mongoose');
const path             = require('path');
const dotenv           = require('dotenv');
const cookieParser     = require('cookie-parser');
const volunteerRoutes  = require('./routes/volunteerRoutes');
const adminRoutes      = require('./routes/adminRoutes');
const donationRoutes   = require('./routes/donationRoutes');   // ← NEW
const donationCtrl     = require('./controllers/donationController'); // ← NEW
const { verifyEmailConnection } = require('./utils/mailer');

dotenv.config();

const app  = express();
const PORT = process.env.PORT || 3000;

// ─── IMPORTANT: Webhook raw body must come BEFORE express.json() ───
// The donation router handles /donate/webhook with its own raw parser.
// Mount donation routes first so the raw middleware applies correctly.
app.use('/donate/webhook',
  express.raw({ type: 'application/json' })
);

// ─── Regular Middleware ────────────────────────────────────────────
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(path.join(__dirname, 'public/uploads')));

// ─── View Engine ──────────────────────────────────────────────────
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// ─── MongoDB ──────────────────────────────────────────────────────
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/acd_volunteers')
  .then(() => console.log('✅ MongoDB connected'))
  .catch(err => console.error('❌ MongoDB error:', err));

verifyEmailConnection();

// ─── Routes ──────────────────────────────────────────────────────
app.use('/volunteer', volunteerRoutes);
app.use('/admin',     adminRoutes);
app.use('/donate',    donationRoutes);                         // ← NEW

// Admin: donation history page (add link in your dashboard.ejs)
// Protected by your existing admin auth middleware in adminRoutes
// If you want to add it manually:
app.get('/admin/donations', /* your existing isAdmin middleware, */ donationCtrl.getDonationHistory);

// ─── Home Route ───────────────────────────────────────────────────
app.get('/', (req, res) => {
  // ── METHOD 6: Hidden URL trigger for admin access ──────────────
  // Visit: https://yoursite.com/?access=x7k2m9qr  → redirects to /admin
  const secret = process.env.ADMIN_URL_SECRET || 'x7k2m9qr';
  if (req.query.access === secret) {
    return res.redirect('/admin');
  }
  // ──────────────────────────────────────────────────────────────
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ─── Start Server ─────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
  console.log(`📋 Admin panel at  http://localhost:${PORT}/admin`);
  console.log(`💚 Donate page at  http://localhost:${PORT}/donate`);
});
