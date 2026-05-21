/**
 * routes/donationRoutes.js
 * Place in: routes/donationRoutes.js
 *
 * Register in server.js:
 *   const donationRoutes = require('./routes/donationRoutes');
 *   app.use('/donate', donationRoutes);
 */

const express    = require('express');
const router     = express.Router();
const ctrl       = require('../controllers/donationController');

// ── Public donation routes ──────────────────────────────────
router.get('/',                  ctrl.getDonationPage);    // GET  /donate
router.post('/create-order',     ctrl.createOrder);        // POST /donate/create-order
router.post('/verify-payment',   ctrl.verifyPayment);      // POST /donate/verify-payment
router.get('/success',           ctrl.getSuccess);         // GET  /donate/success
router.get('/failure',           ctrl.getFailure);         // GET  /donate/failure

// ── Razorpay webhook (raw body needed) ─────────────────────
// IMPORTANT: Add this BEFORE express.json() in server.js or use
// express.raw() on this specific route:
router.post(
  '/webhook',
  express.raw({ type: 'application/json' }),
  (req, res, next) => {
    // Parse raw body back to object for webhook handler
    if (Buffer.isBuffer(req.body)) {
      try { req.body = JSON.parse(req.body.toString()); } catch (e) { /**/ }
    }
    next();
  },
  ctrl.webhook
);

module.exports = router;
