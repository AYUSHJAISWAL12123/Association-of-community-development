/**
 * routes/adminRoutes.js
 * Admin panel routes with express-session authentication and rate limiting.
 */

const express = require('express');
const router  = express.Router();
const rateLimit = require('express-rate-limit');
const adminController = require('../controllers/adminController');
const donationController = require('../controllers/donationController');

// ─── Rate Limiting ──────────────────────────────────────────
// Prevent brute-force attacks on the login route: max 10 attempts / 15 mins
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: 'Too many login attempts from this IP, please try again after 15 minutes.'
});

// ─── Session Auth Middleware ──────────────────────────────────
const requireAdmin = (req, res, next) => {
  if (req.session && req.session.isAdmin) {
    return next();
  }
  res.redirect('/admin');
};

// ─── Routes ──────────────────────────────────────────────────

// Login page (GET) and login handler (POST)
router.get('/',          adminController.showLogin);
router.post('/login',    loginLimiter, adminController.handleLogin);
router.get('/logout',    adminController.logout);

// Protected dashboard routes
router.get('/dashboard',                   requireAdmin, adminController.showDashboard);
router.patch('/volunteer/:id/status',      requireAdmin, adminController.updateStatus);
router.delete('/volunteer/:id',            requireAdmin, adminController.deleteVolunteer);

// Protected donations history route
router.get('/donations',                   requireAdmin, donationController.getDonationHistory);

module.exports = router;
