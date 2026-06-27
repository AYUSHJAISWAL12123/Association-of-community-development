/**
 * controllers/donationController.js
 *
 * Handles: donation page, order creation, payment verification,
 *          webhook, receipt, donation history, email confirmation.
 */

const Razorpay    = require('razorpay');
const crypto      = require('crypto');
const Donation    = require('../models/Donation');
const {
  isEmailConfigured,
  getAdminEmail,
  getSiteUrl,
  sendMail
} = require('../utils/mailer');

// ── Razorpay instance ──────────────────────────────────────
let razorpay;
if (
    process.env.RAZORPAY_KEY_ID &&
    process.env.RAZORPAY_KEY_SECRET
) {
    razorpay = new Razorpay({
        key_id: process.env.RAZORPAY_KEY_ID,
        key_secret: process.env.RAZORPAY_KEY_SECRET
    });

    console.log("✅ Razorpay initialized");
} else {
    console.warn("⚠️  Razorpay keys not added yet — donations will not work.");
}

/* ─────────────────────────────────────────────────────────
   GET /donate
   Renders the donation page
───────────────────────────────────────────────────────── */
exports.getDonationPage = (req, res) => {
  res.render('donation/donate', {
    title:          'Donate | ACD NGO',
    razorpayKeyId:  process.env.RAZORPAY_KEY_ID,
    orgName:        'ACD - Association of Community Development',
    orgLogo:        '/images/gallery-01.png'
  });
};

/* ─────────────────────────────────────────────────────────
   POST /donate/create-order
   Creates a Razorpay order and returns order details as JSON
───────────────────────────────────────────────────────── */
exports.createOrder = async (req, res) => {
  try {
    // ── Guard: Razorpay must be initialized ───────────────
    if (!razorpay) {
      console.error('createOrder error: Razorpay SDK not initialized — check RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in .env');
      return res.status(503).json({ success: false, message: 'Payment service unavailable. Please contact the administrator.' });
    }

    const { amount, donorName, email, mobile, message } = req.body;

    // ── Basic server-side validation ──────────────────────
    if (!amount || isNaN(amount) || Number(amount) < 1) {
      return res.status(400).json({ success: false, message: 'Invalid donation amount.' });
    }
    if (!donorName || !email || !mobile) {
      return res.status(400).json({ success: false, message: 'All fields are required.' });
    }

    const amountInPaise = Math.round(Number(amount) * 100); // Razorpay uses paise

    // ── Create Razorpay order ─────────────────────────────
    const order = await razorpay.orders.create({
      amount:   amountInPaise,
      currency: 'INR',
      receipt:  `rcpt_${Date.now()}`,
      notes: {
        donorName,
        email,
        mobile,
        message: message || ''
      }
    });

    // ── Save pending donation to DB ───────────────────────
    const donation = await Donation.create({
      donorName,
      email,
      mobile,
      message:         message || '',
      amount:          Number(amount),
      razorpayOrderId: order.id,
      status:          'pending'
    });

    res.json({
      success:    true,
      orderId:    order.id,
      amount:     amountInPaise,
      currency:   'INR',
      donationId: donation._id,
      name:       donorName,
      email,
      mobile
    });

  } catch (err) {
    console.error('createOrder error:', err);
    res.status(500).json({ success: false, message: 'Could not create order. Please try again.' });
  }
};

/* ─────────────────────────────────────────────────────────
   POST /donate/verify-payment
   Verifies Razorpay signature and marks donation as success
───────────────────────────────────────────────────────── */
exports.verifyPayment = async (req, res) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      donationId
    } = req.body;

    // ── Verify signature ──────────────────────────────────
    const body          = razorpay_order_id + '|' + razorpay_payment_id;
    const expectedSig   = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(body)
      .digest('hex');

    if (expectedSig !== razorpay_signature) {
      // Signature mismatch — mark donation as failed
      await Donation.findByIdAndUpdate(donationId, { status: 'failed' });
      return res.redirect('/donate/failure?reason=signature_mismatch');
    }

    // ── Fetch payment details from Razorpay ───────────────
    let paymentMethod = 'unknown';
    try {
      const paymentDetails = await razorpay.payments.fetch(razorpay_payment_id);
      paymentMethod = paymentDetails.method || 'unknown';
    } catch (fetchErr) {
      console.warn('Could not fetch payment details (non-critical):', fetchErr.message);
    }

    // ── Update donation record using .save() so pre-save
    //    middleware runs and generates receiptNumber ────────
    const donation = await Donation.findById(donationId);
    if (!donation) {
      return res.redirect('/donate/failure?reason=donation_not_found');
    }
    donation.razorpayPaymentId = razorpay_payment_id;
    donation.razorpaySignature = razorpay_signature;
    donation.status            = 'success';
    donation.paymentMethod     = paymentMethod;
    await donation.save();  // triggers pre('save') → generates receiptNumber

    // ── Send emails (non-blocking) ───────────────────────
    sendDonationEmails(donation).catch(err => {
      console.warn('Donation email error (non-critical):', err.message);
    });

    res.redirect(`/donate/success?id=${donation._id}`);

  } catch (err) {
    console.error('verifyPayment error:', err);
    res.redirect('/donate/failure?reason=server_error');
  }
};

/* ─────────────────────────────────────────────────────────
   GET /donate/success?id=...
   Shows receipt page
───────────────────────────────────────────────────────── */
exports.getSuccess = async (req, res) => {
  try {
    const donation = await Donation.findById(req.query.id);
    if (!donation || donation.status !== 'success') {
      return res.redirect('/donate');
    }
    res.render('donation/success', { donation, title: 'Thank You | ACD NGO' });
  } catch (err) {
    console.error('getSuccess error:', err);
    res.redirect('/donate');
  }
};

/* ─────────────────────────────────────────────────────────
   GET /donate/failure
   Shows failure page
───────────────────────────────────────────────────────── */
exports.getFailure = (req, res) => {
  res.render('donation/failure', {
    reason: req.query.reason || 'unknown',
    title:  'Payment Failed | ACD NGO'
  });
};

/* ─────────────────────────────────────────────────────────
   POST /donate/webhook
   Razorpay webhook (optional but recommended for production)
   Set this URL in Razorpay Dashboard → Webhooks
───────────────────────────────────────────────────────── */
exports.webhook = async (req, res) => {
  try {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
    if (!webhookSecret) return res.status(400).send('Webhook secret not configured');

    const signature     = req.headers['x-razorpay-signature'];
    // Use the raw body string preserved by the route middleware for
    // accurate HMAC verification (JSON.stringify may reorder keys).
    const body          = req.rawBody || JSON.stringify(req.body);
    const expectedSig   = crypto
      .createHmac('sha256', webhookSecret)
      .update(body)
      .digest('hex');

    if (expectedSig !== signature) {
      return res.status(400).send('Invalid webhook signature');
    }

    const event = req.body.event;
    if (event === 'payment.captured') {
      const payment  = req.body.payload.payment.entity;
      await Donation.findOneAndUpdate(
        { razorpayOrderId: payment.order_id },
        {
          razorpayPaymentId: payment.id,
          status:            'success',
          paymentMethod:     payment.method
        }
      );
    }
    if (event === 'payment.failed') {
      const payment = req.body.payload.payment.entity;
      await Donation.findOneAndUpdate(
        { razorpayOrderId: payment.order_id },
        { status: 'failed' }
      );
    }

    res.status(200).json({ received: true });
  } catch (err) {
    console.error('Webhook error:', err);
    res.status(500).send('Webhook error');
  }
};

/* ─────────────────────────────────────────────────────────
   GET /admin/donations
   Donation history for admin panel
───────────────────────────────────────────────────────── */
exports.getDonationHistory = async (req, res) => {
  try {
    const page     = parseInt(req.query.page) || 1;
    const limit    = 20;
    const skip     = (page - 1) * limit;
    const filter   = req.query.status ? { status: req.query.status } : {};

    const [donations, total] = await Promise.all([
      Donation.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Donation.countDocuments(filter)
    ]);

    const totalAmount = await Donation.aggregate([
      { $match: { status: 'success' } },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);

    res.render('admin/donations', {
      title:       'Donation History | Admin',
      donations,
      total,
      page,
      pages:       Math.ceil(total / limit),
      totalAmount: totalAmount[0]?.total || 0
    });
  } catch (err) {
    console.error('getDonationHistory error:', err);
    res.status(500).send('Server error');
  }
};

/* ─────────────────────────────────────────────────────────
   Internal: Email styles (shared)
───────────────────────────────────────────────────────── */
const emailStyles = `
  body { font-family: 'Segoe UI', Arial, sans-serif; background: #FFFDF7; margin: 0; padding: 0; }
  .container { max-width: 600px; margin: 40px auto; background: #fff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 24px rgba(0,0,0,0.08); }
  .header { background: linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%); padding: 40px; text-align: center; }
  .header h1 { color: #E8A523; font-size: 24px; margin: 0; }
  .header p  { color: rgba(255,255,255,0.7); margin: 8px 0 0; font-size: 14px; }
  .body { padding: 36px 40px; }
  .body h2 { color: #1a1a2e; font-size: 20px; margin-top: 0; }
  .body p  { color: #555; line-height: 1.7; font-size: 14px; }
  .details { background: #FDF6E8; border-radius: 12px; padding: 20px 24px; margin: 24px 0; }
  .details table { width: 100%; border-collapse: collapse; }
  .details td { padding: 10px 0; font-size: 14px; color: #444; vertical-align: top; }
  .details td:first-child { font-weight: 600; color: #1a1a2e; width: 140px; }
  .amount-box { text-align: center; background: linear-gradient(135deg, #FFF9EE, #FDF6E8); border-radius: 12px; padding: 20px; margin: 20px 0; }
  .amount-num { font-size: 2rem; font-weight: 800; color: #E8A523; }
  .amount-label { font-size: 12px; text-transform: uppercase; letter-spacing: 0.08em; color: #8B6914; }
  .hinglish { background: #FFF9EE; border-left: 4px solid #E8A523; padding: 16px 20px; border-radius: 0 12px 12px 0; margin: 20px 0; font-style: italic; color: #8B6914; font-size: 14px; }
  .footer { background: #0f0f1e; padding: 24px 40px; text-align: center; }
  .footer p { color: #888; font-size: 12px; margin: 4px 0; }
`;

/* ─────────────────────────────────────────────────────────
   Internal: send donation confirmation email to donor
───────────────────────────────────────────────────────── */
async function sendConfirmationEmail(donation) {
  const dateStr = new Date(donation.createdAt).toLocaleDateString('en-IN', {
    year: 'numeric', month: 'long', day: 'numeric'
  });

  await sendMail({
    to:      donation.email,
    subject: `🎉 Donation Receipt — ₹${donation.amount.toLocaleString('en-IN')} | ACD NGO`,
    html: `
      <!DOCTYPE html><html><head><style>${emailStyles}</style></head><body>
        <div class="container">
          <div class="header">
            <h1>💛 Shukriya, ${donation.donorName}!</h1>
            <p>Association of Community Development</p>
          </div>
          <div class="body">
            <h2>Your donation has been received!</h2>
            <p>Aapke daan se bachcho ki zindagi badlegi. Thank you for your generous contribution.</p>

            <div class="amount-box">
              <div class="amount-label">Donation Amount</div>
              <div class="amount-num">₹${donation.amount.toLocaleString('en-IN')}</div>
            </div>

            <div class="details">
              <table>
                <tr><td>Receipt No.</td><td>${donation.receiptNumber || 'Pending'}</td></tr>
                <tr><td>Payment ID</td><td style="font-size:12px;color:#999;">${donation.razorpayPaymentId}</td></tr>
                <tr><td>Method</td><td style="text-transform:capitalize;">${donation.paymentMethod || 'Online'}</td></tr>
                <tr><td>Date</td><td>${dateStr}</td></tr>
              </table>
            </div>

            <div class="hinglish">
              "Aapki chhoti si madad, bada sa asar kar sakti hai. Har bachche ka sapna poora karne mein aapka yogdaan anmol hai." 🙏
            </div>

            <p>Your contribution helps us educate children, provide nutrition, and protect them from exploitation. This receipt is valid for tax benefits under <strong>Section 80G</strong> of the Income Tax Act.</p>

            <p>With gratitude,<br><strong>The ACD Team</strong></p>
          </div>
          <div class="footer">
            <p>© 2026 Association of Community Development</p>
            <p>📞 +91 70076 81030 · ✉ acdindiafoundation@gmail.com</p>
          </div>
        </div>
      </body></html>`
  });
  console.log(`📧 Donation receipt sent to: ${donation.email}`);
}

/* ─────────────────────────────────────────────────────────
   Internal: send admin notification about new donation
───────────────────────────────────────────────────────── */
async function sendAdminDonationNotification(donation) {
  const adminTo = getAdminEmail();
  const dateStr = new Date(donation.createdAt).toLocaleDateString('en-IN', {
    year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit'
  });

  await sendMail({
    to:      adminTo,
    replyTo: donation.email,
    subject: `💰 New Donation Received — ₹${donation.amount.toLocaleString('en-IN')} from ${donation.donorName}`,
    html: `
      <!DOCTYPE html><html><head><style>${emailStyles}</style></head><body>
        <div class="container">
          <div class="header">
            <h1>💰 New Donation Received</h1>
            <p>ACD Admin Notification</p>
          </div>
          <div class="body">
            <h2>${donation.donorName} just donated ₹${donation.amount.toLocaleString('en-IN')}</h2>

            <div class="details">
              <table>
                <tr><td>Donor Name</td><td>${donation.donorName}</td></tr>
                <tr><td>Email</td><td><a href="mailto:${donation.email}">${donation.email}</a></td></tr>
                <tr><td>Mobile</td><td><a href="tel:+91${donation.mobile}">+91 ${donation.mobile}</a></td></tr>
                <tr><td>Amount</td><td><strong>₹${donation.amount.toLocaleString('en-IN')}</strong></td></tr>
                <tr><td>Receipt No.</td><td>${donation.receiptNumber || 'Pending'}</td></tr>
                <tr><td>Payment ID</td><td style="font-size:12px;">${donation.razorpayPaymentId}</td></tr>
                <tr><td>Method</td><td style="text-transform:capitalize;">${donation.paymentMethod || 'Online'}</td></tr>
                <tr><td>Date</td><td>${dateStr}</td></tr>
                ${donation.message ? `<tr><td>Message</td><td>"${donation.message}"</td></tr>` : ''}
              </table>
            </div>

            <p>View all donations on the <a href="${getSiteUrl()}/admin/dashboard">admin dashboard</a>.</p>
          </div>
          <div class="footer">
            <p>This notification was sent to ${adminTo}</p>
          </div>
        </div>
      </body></html>`
  });
  console.log(`📧 Admin donation alert sent to: ${adminTo}`);
}

/* ─────────────────────────────────────────────────────────
   Internal: send both donation emails (non-blocking)
───────────────────────────────────────────────────────── */
async function sendDonationEmails(donation) {
  if (!isEmailConfigured()) {
    console.warn('⚠️  Skipping donation emails — configure EMAIL_USER and EMAIL_PASS in .env');
    return;
  }

  const results = await Promise.allSettled([
    sendConfirmationEmail(donation),
    sendAdminDonationNotification(donation)
  ]);

  if (results[0].status === 'rejected') {
    console.error('❌ Donor receipt email failed:', results[0].reason?.message || results[0].reason);
  }
  if (results[1].status === 'rejected') {
    console.error('❌ Admin donation alert failed:', results[1].reason?.message || results[1].reason);
  }
}
