const express = require('express');
const router = express.Router();

// Middleware Imports
const { protect } = require('../middleware/authMiddleware');
const { protectAdmin } = require('../middleware/adminMiddleware'); // Assuming this exists

// --- Corrected Controller Import ---
// All functions, including rejectVendor, are now imported.
const {
  getPendingVendors,
  approveVendor,
  rejectVendor // This was missing from the import list
} = require('../controllers/adminController');
// ---------------------------------

// --- Admin Routes ---
// All routes are protected and require admin privileges.

// GET /api/admin/pending-vendors
router.get('/pending-vendors', protect, protectAdmin, getPendingVendors);

// PUT /api/admin/vendors/:vendorId/approve
router.put('/vendors/:vendorId/approve', protect, protectAdmin, approveVendor);

// PUT /api/admin/vendors/:vendorId/reject
router.put('/vendors/:vendorId/reject', protect, protectAdmin, rejectVendor);


module.exports = router;
