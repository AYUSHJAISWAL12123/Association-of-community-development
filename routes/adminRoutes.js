/**
 * routes/adminRoutes.js
 * Admin panel routes with simple cookie-based authentication.
 */

const express = require('express');
const router  = express.Router();
const adminController = require('../controllers/adminController');

// ─── Simple Auth Middleware ───────────────────────────────────
// Checks if the admin cookie is present. For production, use express-session.
const requireAdmin = (req, res, next) => {
  if (req.cookies && req.cookies.adminAuth === 'true') {
    return next();
  }
  res.redirect('/admin');
};

// ─── Routes ──────────────────────────────────────────────────

// Login page (GET) and login handler (POST)
router.get('/',          adminController.showLogin);
router.post('/login',    adminController.handleLogin);
router.get('/logout',    adminController.logout);

// Protected dashboard routes
router.get('/dashboard',                   requireAdmin, adminController.showDashboard);
router.patch('/volunteer/:id/status',      requireAdmin, adminController.updateStatus);
router.delete('/volunteer/:id',            requireAdmin, adminController.deleteVolunteer);

module.exports = router;
