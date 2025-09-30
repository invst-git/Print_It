const express = require('express');
const router = express.Router();

// Middleware Imports
// --- This is the corrected import statement ---
const upload = require('../middleware/uploadMiddleware');
// ------------------------------------------
const { protect } = require('../middleware/authMiddleware');
const { protectVendor } = require('../middleware/vendorMiddleware');

// Consolidated Controller Import
const {
  registerVendor,
  getActiveVendors,
  getVendorOrders,
  verifyPickupCode
} = require('../controllers/vendorController');

// --- Public Routes ---

// GET /api/vendors - Get all active vendors
router.get('/', getActiveVendors);

// POST /api/vendors/register - New vendor application
router.post('/register', upload.array('idProofs', 2), registerVendor);

// --- Private Vendor Routes (Require Login) ---

// GET /api/vendors/orders - Get orders for the logged-in vendor
router.get('/orders', protect, protectVendor, getVendorOrders);

// POST /api/vendors/orders/verify-pickup - Complete an order
router.post('/orders/verify-pickup', protect, protectVendor, verifyPickupCode);

module.exports = router;
