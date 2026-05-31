/**

 *
 * Handles: donation page, order creation, payment verification,
 *          webhook, receipt, donation history, email confirmation.
 */

const Razorpay    = require('razorpay');
const crypto      = require('crypto');
const nodemailer  = require('nodemailer');
const Donation    = require('../models/Donation');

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

// ── Nodemailer transporter ─────────────────────────────────
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

/* ─────────────────────────────────────────────────────────
   GET /donate
   Renders the donation page
───────────────────────────────────────────────────────── */
exports.getDonationPage = (req, res) => {
  res.render('donation/donate', {
    title:          'Donate | ACD NGO',
    razorpayKeyId:  process.env.RAZORPAY_KEY_ID,
    orgName:        'ACD NGO',
    orgLogo:        '/images/logo.png'   // update to your logo path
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

    // ── Send confirmation email ───────────────────────────
    try {
      await sendConfirmationEmail(donation);
    } catch (mailErr) {
      console.warn('Email send failed (non-critical):', mailErr.message);
    }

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
   Internal: send confirmation email
───────────────────────────────────────────────────────── */
async function sendConfirmationEmail(donation) {
  const html = `
  <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;background:#f9fafb;padding:24px;border-radius:12px;">
    <div style="text-align:center;margin-bottom:24px;">
      <h1 style="color:#4f46e5;margin:0;">Thank You for Your Donation! 💚</h1>
    </div>
    <div style="background:#fff;padding:20px;border-radius:8px;border:1px solid #e5e7eb;">
      <p style="font-size:16px;color:#374151;">Dear <strong>${donation.donorName}</strong>,</p>
      <p style="color:#6b7280;">Your generous donation has been received. Here are the details:</p>
      <table style="width:100%;border-collapse:collapse;margin:16px 0;">
        <tr style="background:#f3f4f6;"><td style="padding:10px;font-weight:bold;color:#374151;">Receipt No.</td><td style="padding:10px;color:#4f46e5;">${donation.receiptNumber}</td></tr>
        <tr><td style="padding:10px;font-weight:bold;color:#374151;">Amount</td><td style="padding:10px;">₹${donation.amount.toLocaleString('en-IN')}</td></tr>
        <tr style="background:#f3f4f6;"><td style="padding:10px;font-weight:bold;color:#374151;">Payment ID</td><td style="padding:10px;font-size:13px;color:#6b7280;">${donation.razorpayPaymentId}</td></tr>
        <tr><td style="padding:10px;font-weight:bold;color:#374151;">Date</td><td style="padding:10px;">${new Date(donation.createdAt).toLocaleDateString('en-IN',{year:'numeric',month:'long',day:'numeric'})}</td></tr>
      </table>
      <p style="color:#6b7280;font-size:14px;">Your contribution helps us make a real difference in our community. This is your official receipt for tax purposes (Section 80G).</p>
    </div>
    <p style="text-align:center;color:#9ca3af;font-size:12px;margin-top:16px;">ACD NGO · Nagpur, Maharashtra · contact@acdngo.org</p>
  </div>`;

  await transporter.sendMail({
    from:    `"ACD NGO" <${process.env.EMAIL_USER}>`,
    to:      donation.email,
    subject: `Donation Receipt — ₹${donation.amount} | ACD NGO`,
    html
  });
}
