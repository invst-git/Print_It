const express = require('express');
const router = express.Router();
const { createPaymentOrder, verifyPayment } = require('../controllers/paymentController'); // Update this line
const { protect } = require('../middleware/authMiddleware');

router.post('/order', protect, createPaymentOrder);
router.post('/verify', protect, verifyPayment); // Add this line

module.exports = router;
