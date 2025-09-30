const express = require('express');
const router = express.Router();
const upload = require('../middleware/uploadMiddleware');
const { 
  createOrder, 
  updateOrderStatus,
  getMyOrders,
  getOrderById,
  uploadOrderFile,
  createPaymentOrder, // Import the new controller function
  verifyPayment,      // Import the new controller function
} = require('../controllers/orderController');
const { protect } = require('../middleware/authMiddleware');

// General routes
router.route('/')
  .get(protect, getMyOrders)
  .post(protect, createOrder);

// Payment verification route
router.post('/verify-payment', protect, verifyPayment);

// Routes specific to an order ID
router.route('/:id')
  .get(protect, getOrderById);

// Route for file upload for a specific order
router.post('/:id/upload', protect, upload.single('document'), uploadOrderFile);

// New route for creating a payment for a specific order
router.post('/:orderId/create-payment-order', protect, createPaymentOrder);

// This route was missing and is now correctly handled by the order controller
router.put('/:id/status', protect, updateOrderStatus);

module.exports = router;
