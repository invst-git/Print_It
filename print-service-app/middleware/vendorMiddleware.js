const pool = require('../config/db');

// This middleware runs AFTER the 'protect' middleware.
// Its job is to verify that the logged-in user is a vendor
// and attach their vendor_id to the request object.
const protectVendor = async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({ message: 'Not authorized, no user found' });
    }

    const userId = req.user.user_id;

    const vendorResult = await pool.query(
      'SELECT vendor_id FROM Vendors WHERE user_id = $1 AND status = \'active\'', 
      [userId]
    );

    if (vendorResult.rows.length === 0) {
      // This user is not an active vendor.
      return res.status(403).json({ message: 'Not authorized as a vendor' });
    }

    // Attach the vendor_id to the user object on the request
    req.user.vendor_id = vendorResult.rows[0].vendor_id;
    
    next();
  } catch (err) {
    console.error('Vendor protection middleware error:', err);
    res.status(500).send('Server Error');
  }
};

module.exports = { protectVendor };
