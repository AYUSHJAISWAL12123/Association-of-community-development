/**
 * models/Volunteer.js
 * Mongoose schema for volunteer registrations.
 */

const mongoose = require('mongoose');

const volunteerSchema = new mongoose.Schema({
  fullName: {
    type: String,
    required: [true, 'Full name is required'],
    trim: true,
    maxlength: [100, 'Name cannot exceed 100 characters']
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    trim: true,
    lowercase: true,
    match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email address']
  },
  phone: {
    type: String,
    required: [true, 'Phone number is required'],
    trim: true,
    match: [/^[6-9]\d{9}$/, 'Please enter a valid 10-digit Indian mobile number']
  },
  age: {
    type: Number,
    required: [true, 'Age is required'],
    min: [16, 'You must be at least 16 years old'],
    max: [80, 'Age cannot exceed 80']
  },
  city: {
    type: String,
    required: [true, 'City is required'],
    trim: true
  },
  skills: {
    type: [String],          // Array of selected skill tags
    required: [true, 'Please select at least one skill'],
    validate: [arr => arr.length > 0, 'Please select at least one skill']
  },
  availability: {
    type: String,
    required: [true, 'Please select your availability'],
    enum: ['Weekdays', 'Weekends', 'Both', 'Flexible']
  },
  motivation: {
    type: String,
    required: [true, 'Please tell us why you want to volunteer'],
    trim: true,
    maxlength: [1000, 'Motivation cannot exceed 1000 characters']
  },
  profilePhoto: {
    type: String,            // Stores the filename of uploaded image
    default: null
  },
  status: {
    type: String,
    enum: ['Pending', 'Approved', 'Rejected'],
    default: 'Pending'
  },
  submittedAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Volunteer', volunteerSchema);
