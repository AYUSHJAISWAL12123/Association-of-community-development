/**
 * controllers/adminController.js
 * Handles admin dashboard: listing, filtering, deleting volunteers.
 *
 * Security notes:
 * - Uses express-session (req.session.isAdmin) instead of plain cookies
 * - Search input is regex-sanitized to prevent ReDoS
 * - Wrong-password responses have a 500ms delay to slow brute-force
 */

const Volunteer = require('../models/Volunteer');
const fs        = require('fs');
const path      = require('path');

/**
 * Escape special regex characters in a string to prevent ReDoS.
 */
function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * GET /admin
 * Show login page or redirect to dashboard.
 */
exports.showLogin = (req, res) => {
  res.render('admin/login', { error: null });
};

/**
 * POST /admin/login
 * Session-based admin authentication.
 */
exports.handleLogin = async (req, res) => {
  const { password } = req.body;

  if (password === process.env.ADMIN_PASSWORD) {
    req.session.isAdmin = true;
    return res.redirect('/admin/dashboard');
  }

  // 500ms delay on wrong password to slow brute-force attempts
  await new Promise(resolve => setTimeout(resolve, 500));
  res.render('admin/login', { error: 'Incorrect password. Please try again.' });
};

/**
 * GET /admin/dashboard
 * Show all volunteer submissions in a table.
 */
exports.showDashboard = async (req, res) => {
  try {
    const { status, search } = req.query;

    // Build filter query
    let query = {};
    if (status && status !== 'all') query.status = status;
    if (search) {
      // Sanitize search input — escape special regex characters
      const sanitized = escapeRegex(search);
      const re = new RegExp(sanitized, 'i');
      query.$or = [{ fullName: re }, { email: re }, { city: re }];
    }

    const volunteers = await Volunteer.find(query).sort({ submittedAt: -1 });
    const total      = await Volunteer.countDocuments();
    const pending    = await Volunteer.countDocuments({ status: 'Pending' });
    const approved   = await Volunteer.countDocuments({ status: 'Approved' });
    const rejected   = await Volunteer.countDocuments({ status: 'Rejected' });

    res.render('admin/dashboard', {
      volunteers,
      stats: { total, pending, approved, rejected },
      filters: { status: status || 'all', search: search || '' }
    });
  } catch (err) {
    console.error('❌ Dashboard error:', err);
    res.status(500).send('Server error loading dashboard.');
  }
};

/**
 * PATCH /admin/volunteer/:id/status
 * Update volunteer status (Approved / Rejected / Pending).
 */
exports.updateStatus = async (req, res) => {
  try {
    const { status } = req.body;
    if (!['Pending', 'Approved', 'Rejected'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status.' });
    }
    await Volunteer.findByIdAndUpdate(req.params.id, { status });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Update failed.' });
  }
};

/**
 * DELETE /admin/volunteer/:id
 * Delete a volunteer record and their uploaded photo.
 */
exports.deleteVolunteer = async (req, res) => {
  try {
    const volunteer = await Volunteer.findById(req.params.id);
    if (!volunteer) {
      return res.status(404).json({ success: false, message: 'Volunteer not found.' });
    }

    // Delete uploaded profile photo if it exists
    if (volunteer.profilePhoto) {
      const photoPath = path.join(__dirname, '..', 'public', 'uploads', volunteer.profilePhoto);
      if (fs.existsSync(photoPath)) fs.unlinkSync(photoPath);
    }

    await Volunteer.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Volunteer deleted successfully.' });
  } catch (err) {
    console.error('❌ Delete error:', err);
    res.status(500).json({ success: false, message: 'Delete failed.' });
  }
};

/**
 * GET /admin/logout
 * Destroys the session and redirects to login.
 */
exports.logout = (req, res) => {
  req.session.destroy(() => {
    res.redirect('/admin');
  });
};
