/**
 * routes/volunteerRoutes.js
 * Defines the POST /volunteer/register endpoint.
 * Applies multer (file upload) and express-validator (input validation).
 */

const express  = require('express');
const router   = express.Router();
const multer   = require('multer');
const path     = require('path');
const { body } = require('express-validator');
const volunteerController = require('../controllers/volunteerController');

// ─── Multer Storage Configuration ────────────────────────────
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    // Files are saved to public/uploads/
    cb(null, path.join(__dirname, '..', 'public', 'uploads'));
  },
  filename: (req, file, cb) => {
    // Generate unique filename: timestamp-originalname
    const uniqueName = `${Date.now()}-${file.originalname.replace(/\s+/g, '_')}`;
    cb(null, uniqueName);
  }
});

// File filter — only allow image types
const fileFilter = (req, file, cb) => {
  const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
  if (allowed.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Only image files (jpg, png, webp, gif) are allowed.'), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 3 * 1024 * 1024 }  // Max 3 MB
});

// ─── Validation Rules ────────────────────────────────────────
const volunteerValidation = [
  body('fullName')
    .trim()
    .notEmpty().withMessage('Full name is required.')
    .isLength({ min: 2, max: 100 }).withMessage('Name must be 2–100 characters.'),

  body('email')
    .trim()
    .notEmpty().withMessage('Email is required.')
    .isEmail().withMessage('Please enter a valid email address.')
    .normalizeEmail(),

  body('phone')
    .trim()
    .notEmpty().withMessage('Phone number is required.')
    .matches(/^[6-9]\d{9}$/).withMessage('Enter a valid 10-digit Indian mobile number.'),

  body('age')
    .notEmpty().withMessage('Age is required.')
    .isInt({ min: 16, max: 80 }).withMessage('Age must be between 16 and 80.'),

  body('city')
    .trim()
    .notEmpty().withMessage('City is required.')
    .isLength({ min: 2, max: 60 }).withMessage('City must be 2–60 characters.'),

  body('availability')
    .notEmpty().withMessage('Please select your availability.')
    .isIn(['Weekdays', 'Weekends', 'Both', 'Flexible']).withMessage('Invalid availability option.'),

  body('motivation')
    .trim()
    .notEmpty().withMessage('Please tell us why you want to volunteer.')
    .isLength({ min: 20, max: 1000 }).withMessage('Motivation must be 20–1000 characters.')
];

// ─── Route ───────────────────────────────────────────────────
// POST /volunteer/register
router.post(
  '/register',
  upload.single('profilePhoto'),   // Handle optional file upload
  volunteerValidation,             // Validate & sanitize inputs
  volunteerController.registerVolunteer
);

module.exports = router;
