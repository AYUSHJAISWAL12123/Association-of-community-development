/**
 * models/Donation.js
 * Place in: models/Donation.js
 *
 * Mongoose schema for online donations via Razorpay.
 */

const mongoose = require('mongoose');

const donationSchema = new mongoose.Schema({
  // ── Donor Info ──────────────────────────────────────────
  donorName: {
    type: String,
    required: [true, 'Donor name is required'],
    trim: true,
    maxlength: [100, 'Name cannot exceed 100 characters']
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    trim: true,
    lowercase: true,
    match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email']
  },
  mobile: {
    type: String,
    required: [true, 'Mobile number is required'],
    match: [/^[6-9]\d{9}$/, 'Please enter a valid 10-digit Indian mobile number']
  },
  message: {
    type: String,
    trim: true,
    maxlength: [300, 'Message cannot exceed 300 characters'],
    default: ''
  },

  // ── Payment Info ─────────────────────────────────────────
  amount: {
    type: Number,
    required: [true, 'Donation amount is required'],
    min: [1, 'Amount must be at least ₹1']
  },
  currency: {
    type: String,
    default: 'INR'
  },
  // Razorpay IDs
  razorpayOrderId:   { type: String, default: null },
  razorpayPaymentId: { type: String, default: null },
  razorpaySignature: { type: String, default: null },

  // ── Status ───────────────────────────────────────────────
  status: {
    type: String,
    enum: ['pending', 'success', 'failed'],
    default: 'pending'
  },
  paymentMethod: {
    type: String,   // 'upi', 'card', 'netbanking', 'wallet', 'qr'
    default: null
  },

  // ── Receipt ──────────────────────────────────────────────
  receiptNumber: {
    type: String,
    unique: true,
    sparse: true   // null values are not considered for uniqueness
  },

  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

// Auto-generate receipt number on successful payment
donationSchema.pre('save', function (next) {
  this.updatedAt = new Date();
  if (this.status === 'success' && !this.receiptNumber) {
    const ts   = Date.now().toString(36).toUpperCase();
    const rand = Math.random().toString(36).slice(2, 5).toUpperCase();
    this.receiptNumber = `ACD-${ts}-${rand}`;
  }
  next();
});

module.exports = mongoose.model('Donation', donationSchema);
