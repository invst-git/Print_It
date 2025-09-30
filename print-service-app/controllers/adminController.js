const pool = require('../config/db');

// @desc    Get all vendors pending approval
// @route   GET /api/admin/pending-vendors
// @access  Private/Admin
const getPendingVendors = async (req, res) => {
  try {
    const vendors = await pool.query("SELECT * FROM Vendors WHERE status = 'pending_approval'");
    res.json(vendors.rows);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
};
const { sendEmail } = require('../services/emailService'); // Make sure this is imported

// @desc    Approve a vendor
// @route   PUT /api/admin/vendors/:id/approve
// @access  Private/Admin
const approveVendor = async (req, res) => {
    const { vendorId } = req.params;
    try {
        // Update vendor status to active
        const result = await pool.query(
            "UPDATE Vendors SET status = 'active' WHERE vendor_id = $1 RETURNING contact_email",
            [vendorId]
        );
        // Send approval email
        const vendorEmail = result.rows[0].contact_email;
        await sendEmail({
            to: vendorEmail,
            subject: 'Your Vendor Application has been Approved!',
            text: 'Congratulations! Your vendor account is now active. You can log in using your credentials to start receiving orders.'
        });
        res.json({ message: 'Vendor approved and notified.' });
    } catch (err) { /* ... error handling ... */ }
};

// This new function rejects a vendor
const rejectVendor = async (req, res) => {
    const { vendorId } = req.params;
    try {
        // Update vendor status to rejected
        const result = await pool.query(
            "UPDATE Vendors SET status = 'rejected' WHERE vendor_id = $1 RETURNING contact_email",
            [vendorId]
        );
        // Send rejection email
        const vendorEmail = result.rows[0].contact_email;
        await sendEmail({
            to: vendorEmail,
            subject: 'Update on Your Vendor Application',
            text: 'Thank you for your interest. After reviewing your application, we have decided not to proceed at this time. We wish you the best.'
        });
        res.json({ message: 'Vendor rejected and notified.' });
    } catch (err) { /* ... error handling ... */ }
};

module.exports = { getPendingVendors, approveVendor, rejectVendor, sendEmail};
