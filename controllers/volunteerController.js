/**
 * controllers/volunteerController.js
 * Handles volunteer form submission, validation, file upload, and email.
 */

const { validationResult } = require('express-validator');
const Volunteer = require('../models/Volunteer');
const nodemailer = require('nodemailer');

// ─── Nodemailer transporter ───────────────────────────────────
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

/**
 * Send confirmation email to the volunteer.
 * Called after successful DB save.
 */
async function sendConfirmationEmail(volunteer) {
  const mailOptions = {
    from: `"ACD - Association of Community Development" <${process.env.EMAIL_USER}>`,
    to: volunteer.email,
    subject: '🌍 Thank you for volunteering with ACD!',
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: 'Segoe UI', Arial, sans-serif; background: #f5f5f5; margin: 0; padding: 0; }
          .container { max-width: 600px; margin: 40px auto; background: #fff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 24px rgba(0,0,0,0.08); }
          .header { background: linear-gradient(135deg, #2B8FBF 0%, #7B4CA0 60%, #C94F3A 100%); padding: 40px; text-align: center; }
          .header h1 { color: #fff; font-size: 26px; margin: 0; }
          .header p  { color: rgba(255,255,255,0.8); margin: 8px 0 0; font-size: 14px; }
          .body { padding: 36px 40px; }
          .body h2 { color: #1a1a2e; font-size: 20px; margin-top: 0; }
          .body p  { color: #555; line-height: 1.7; font-size: 14px; }
          .details { background: #f8fafc; border-radius: 12px; padding: 20px 24px; margin: 24px 0; }
          .details table { width: 100%; border-collapse: collapse; }
          .details td { padding: 8px 0; font-size: 14px; color: #444; }
          .details td:first-child { font-weight: 600; color: #1a1a2e; width: 140px; }
          .badge { display: inline-block; background: rgba(59,173,138,0.12); color: #3BAD8A; border-radius: 20px; padding: 4px 12px; font-size: 12px; font-weight: 600; margin: 2px; }
          .footer { background: #0f0f1e; padding: 24px 40px; text-align: center; }
          .footer p { color: #555; font-size: 12px; margin: 4px 0; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🌍 Welcome, ${volunteer.fullName}!</h1>
            <p>Association of Community Development</p>
          </div>
          <div class="body">
            <h2>Thank you for signing up as a volunteer!</h2>
            <p>We've received your application and our team will review it within <strong>2–3 business days</strong>. We'll reach out to you on your email or phone to discuss next steps.</p>
            <div class="details">
              <table>
                <tr><td>Name</td><td>${volunteer.fullName}</td></tr>
                <tr><td>Email</td><td>${volunteer.email}</td></tr>
                <tr><td>Phone</td><td>${volunteer.phone}</td></tr>
                <tr><td>City</td><td>${volunteer.city}</td></tr>
                <tr><td>Availability</td><td>${volunteer.availability}</td></tr>
                <tr>
                  <td>Skills</td>
                  <td>${volunteer.skills.map(s => `<span class="badge">${s}</span>`).join(' ')}</td>
                </tr>
              </table>
            </div>
            <p>In the meantime, follow us on social media and share our work with your network. Every share helps us reach more communities!</p>
            <p>With gratitude,<br><strong>The ACD Team</strong></p>
          </div>
          <div class="footer">
            <p>© 2026 Association of Community Development</p>
            <p>Building stronger communities, one person at a time.</p>
          </div>
        </div>
      </body>
      </html>
    `
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`📧 Confirmation email sent to ${volunteer.email}`);
  } catch (err) {
    // Don't crash the app if email fails — just log it
    console.error('⚠️  Email sending failed:', err.message);
  }
}

/**
 * POST /volunteer/register
 * Main controller that handles form submission.
 */
exports.registerVolunteer = async (req, res) => {
  // 1. Check express-validator results
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: errors.array()[0].msg
    });
  }

  try {
    // 2. Parse skills (sent as comma-separated string or array)
    let skills = req.body.skills;
    if (typeof skills === 'string') {
      skills = skills.split(',').map(s => s.trim()).filter(Boolean);
    }
    if (!skills || skills.length === 0) {
      return res.status(400).json({ success: false, message: 'Please select at least one skill.' });
    }

    // 3. Build volunteer document
    const volunteerData = {
      fullName:     req.body.fullName,
      email:        req.body.email,
      phone:        req.body.phone,
      age:          Number(req.body.age),
      city:         req.body.city,
      skills,
      availability: req.body.availability,
      motivation:   req.body.motivation,
      profilePhoto: req.file ? req.file.filename : null
    };

    // 4. Check for duplicate email
    const existing = await Volunteer.findOne({ email: volunteerData.email });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'An application with this email already exists. We\'ll be in touch!'
      });
    }

    // 5. Save to MongoDB
    const volunteer = new Volunteer(volunteerData);
    await volunteer.save();

    // 6. Send confirmation email (non-blocking)
    sendConfirmationEmail(volunteer);

    // 7. Respond with success
    return res.status(201).json({
      success: true,
      message: `Thank you, ${volunteer.fullName}! Your application has been submitted. Check your email for confirmation.`
    });

  } catch (err) {
    console.error('❌ Error saving volunteer:', err);
    return res.status(500).json({
      success: false,
      message: 'Something went wrong on our end. Please try again shortly.'
    });
  }
};
