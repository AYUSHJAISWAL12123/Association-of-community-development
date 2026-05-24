/**
 * controllers/volunteerController.js
 * Handles volunteer form submission, validation, file upload, and email.
 */

const { validationResult } = require('express-validator');
const Volunteer = require('../models/Volunteer');
const {
  isEmailConfigured,
  getAdminEmail,
  getSiteUrl,
  sendMail
} = require('../utils/mailer');

function formatSkills(skills) {
  const list = Array.isArray(skills) ? skills : [];
  return list.map((s) => `<span class="badge">${s}</span>`).join(' ') || '—';
}

function volunteerDetailsTable(volunteer) {
  const photoRow = volunteer.profilePhoto
    ? `<tr><td>Photo</td><td><a href="${getSiteUrl()}/uploads/${volunteer.profilePhoto}">View uploaded photo</a></td></tr>`
    : '';

  return `
    <table>
      <tr><td>Name</td><td>${volunteer.fullName}</td></tr>
      <tr><td>Email</td><td><a href="mailto:${volunteer.email}">${volunteer.email}</a></td></tr>
      <tr><td>Phone</td><td><a href="tel:${volunteer.phone}">${volunteer.phone}</a></td></tr>
      <tr><td>Age</td><td>${volunteer.age}</td></tr>
      <tr><td>City</td><td>${volunteer.city}</td></tr>
      <tr><td>Availability</td><td>${volunteer.availability}</td></tr>
      <tr><td>Skills</td><td>${formatSkills(volunteer.skills)}</td></tr>
      <tr><td>Motivation</td><td>${volunteer.motivation}</td></tr>
      ${photoRow}
    </table>`;
}

const emailStyles = `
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
  .details td { padding: 8px 0; font-size: 14px; color: #444; vertical-align: top; }
  .details td:first-child { font-weight: 600; color: #1a1a2e; width: 140px; }
  .badge { display: inline-block; background: rgba(59,173,138,0.12); color: #3BAD8A; border-radius: 20px; padding: 4px 12px; font-size: 12px; font-weight: 600; margin: 2px; }
  .footer { background: #0f0f1e; padding: 24px 40px; text-align: center; }
  .footer p { color: #888; font-size: 12px; margin: 4px 0; }
`;

async function sendConfirmationEmail(volunteer) {
  await sendMail({
    to: volunteer.email,
    subject: '🌍 Thank you for volunteering with ACD!',
    html: `
      <!DOCTYPE html><html><head><style>${emailStyles}</style></head><body>
        <div class="container">
          <div class="header">
            <h1>🌍 Welcome, ${volunteer.fullName}!</h1>
            <p>Association of Community Development</p>
          </div>
          <div class="body">
            <h2>Thank you for signing up as a volunteer!</h2>
            <p>We've received your application and our team will review it within <strong>2–3 business days</strong>. We'll reach out on your email or phone to discuss next steps.</p>
            <div class="details">${volunteerDetailsTable(volunteer)}</div>
            <p>With gratitude,<br><strong>The ACD Team</strong></p>
          </div>
          <div class="footer">
            <p>© 2026 Association of Community Development</p>
          </div>
        </div>
      </body></html>`
  });
  console.log(`📧 Confirmation sent to applicant: ${volunteer.email}`);
}

async function sendAdminNotificationEmail(volunteer) {
  const adminTo = getAdminEmail();
  await sendMail({
    to: adminTo,
    replyTo: volunteer.email,
    subject: `🆕 New volunteer application — ${volunteer.fullName}`,
    html: `
      <!DOCTYPE html><html><head><style>${emailStyles}</style></head><body>
        <div class="container">
          <div class="header">
            <h1>New volunteer application</h1>
            <p>ACD Admin notification</p>
          </div>
          <div class="body">
            <h2>${volunteer.fullName} just applied</h2>
            <p>Review the details below. You can also open the <a href="${getSiteUrl()}/admin/dashboard">admin dashboard</a>.</p>
            <div class="details">${volunteerDetailsTable(volunteer)}</div>
            <p>Submitted at: ${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}</p>
          </div>
          <div class="footer">
            <p>This message was sent to ${adminTo}</p>
          </div>
        </div>
      </body></html>`
  });
  console.log(`📧 Admin alert sent to: ${adminTo}`);
}

async function sendVolunteerEmails(volunteer) {
  if (!isEmailConfigured()) {
    console.warn('⚠️  Skipping emails — configure EMAIL_USER and EMAIL_PASS in .env');
    return { applicant: false, admin: false, error: 'not_configured' };
  }

  const results = await Promise.allSettled([
    sendConfirmationEmail(volunteer),
    sendAdminNotificationEmail(volunteer)
  ]);

  const applicant = results[0].status === 'fulfilled';
  const admin = results[1].status === 'fulfilled';

  if (!applicant) {
    console.error('❌ Applicant email failed:', results[0].reason?.message || results[0].reason);
  }
  if (!admin) {
    console.error('❌ Admin email failed:', results[1].reason?.message || results[1].reason);
  }

  return {
    applicant,
    admin,
    error: !applicant && !admin ? 'send_failed' : null
  };
}

/**
 * POST /volunteer/register
 */
exports.registerVolunteer = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: errors.array()[0].msg
    });
  }

  try {
    let skills = req.body.skills;
    if (typeof skills === 'string') {
      skills = skills.split(',').map((s) => s.trim()).filter(Boolean);
    }
    if (!skills || skills.length === 0) {
      return res.status(400).json({ success: false, message: 'Please select at least one skill.' });
    }

    const volunteerData = {
      fullName: req.body.fullName,
      email: req.body.email,
      phone: req.body.phone,
      age: Number(req.body.age),
      city: req.body.city,
      skills,
      availability: req.body.availability,
      motivation: req.body.motivation,
      profilePhoto: req.file ? req.file.filename : null
    };

    const existing = await Volunteer.findOne({ email: volunteerData.email });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: "An application with this email already exists. We'll be in touch!"
      });
    }

    const volunteer = new Volunteer(volunteerData);
    await volunteer.save();

    const emailStatus = await sendVolunteerEmails(volunteer);

    let message = `Thank you, ${volunteer.fullName}! Your application has been submitted.`;
    if (emailStatus.applicant) {
      message += ' A confirmation email has been sent to your inbox.';
    } else if (emailStatus.error === 'not_configured') {
      message += ' (Email is not set up on the server yet — our team will still review your application.)';
    } else if (!emailStatus.applicant) {
      message += ' We could not send a confirmation email right now, but your application was saved.';
    }

    return res.status(201).json({
      success: true,
      message,
      emailSent: emailStatus.applicant,
      adminNotified: emailStatus.admin
    });
  } catch (err) {
    console.error('❌ Error saving volunteer:', err);
    return res.status(500).json({
      success: false,
      message: 'Something went wrong on our end. Please try again shortly.'
    });
  }
};
