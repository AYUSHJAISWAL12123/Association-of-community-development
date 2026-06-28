/**
 * Shared Nodemailer setup for volunteer & donation emails.
 * Requires .env: EMAIL_USER, EMAIL_PASS
 * Optional: ADMIN_EMAIL (defaults to EMAIL_USER), SMTP_HOST, SMTP_PORT, SITE_URL
 */

const nodemailer = require('nodemailer');

let transporter = null;

function isEmailConfigured() {
  return Boolean(process.env.EMAIL_USER && process.env.EMAIL_PASS);
}

function getAdminEmail() {
  return process.env.ADMIN_EMAIL || process.env.EMAIL_USER;
}

function getSiteUrl() {
  return (process.env.SITE_URL || `http://localhost:${process.env.PORT || 3000}`).replace(/\/$/, '');
}

function createTransporter() {
  if (!isEmailConfigured()) return null;

  if (process.env.SMTP_HOST) {
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
      }
    });
  }

  return nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 587,
    secure: false, // Use TLS on port 587
    requireTLS: true,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS
    },
    tls: {
      rejectUnauthorized: false
    },
    // Force Node.js to resolve IPv4, fixing Render's IPv6 timeout bug
    name: 'acdindiafoundation',
    pool: true,
    family: 4
  });
}

async function getTransporter() {
  if (!isEmailConfigured()) return null;
  if (!transporter) transporter = createTransporter();
  return transporter;
}

/** Call once at server start — logs whether SMTP is reachable */
async function verifyEmailConnection() {
  if (!isEmailConfigured()) {
    console.warn('⚠️  Email not configured: set EMAIL_USER and EMAIL_PASS in .env');
    console.warn('   Volunteer confirmations and admin alerts will NOT be sent.');
    return false;
  }

  try {
    const t = await getTransporter();
    await t.verify();
    console.log(`✅ Email ready (sending as ${process.env.EMAIL_USER}, admin → ${getAdminEmail()})`);
    return true;
  } catch (err) {
    console.error('❌ Email connection failed:', err.message);
    console.error('   Fix EMAIL_USER / EMAIL_PASS (use a Gmail App Password, not your login password).');
    return false;
  }
}

async function sendMail(options) {
  const t = await getTransporter();
  if (!t) {
    throw new Error('Email is not configured (missing EMAIL_USER or EMAIL_PASS in .env)');
  }

  return t.sendMail({
    from: `"ACD - Association of Community Development" <${process.env.EMAIL_USER}>`,
    ...options
  });
}

module.exports = {
  isEmailConfigured,
  getAdminEmail,
  getSiteUrl,
  verifyEmailConnection,
  sendMail
};
