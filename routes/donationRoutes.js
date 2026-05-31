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

// ── Razorpay webhook (raw body needed for HMAC verification) ──
// We need the raw request body string for signature verification.
// Since express.json() may have already parsed the body, we store
// the raw body string on req.rawBody for the controller to use.
router.post(
  '/webhook',
  express.raw({ type: 'application/json' }),
  (req, res, next) => {
    if (Buffer.isBuffer(req.body)) {
      // express.raw() captured the body — store raw string, then parse
      req.rawBody = req.body.toString();
      try { req.body = JSON.parse(req.rawBody); } catch (e) { /**/ }
    } else if (typeof req.body === 'object' && req.body !== null) {
      // express.json() already parsed it — reconstruct raw string
      req.rawBody = JSON.stringify(req.body);
    }
    next();
  },
  ctrl.webhook
);

module.exports = router;
