const express = require('express');
const router = express.Router();

const {
  registerUser,
  loginUser,
  getUserProfile,
  isVendor, // Import the new controller function
} = require('../controllers/userController');

// Import the protection middleware
const { protect } = require('../middleware/authMiddleware');

// Public Routes
router.post('/register', registerUser);
router.post('/login', loginUser);

// Private Route
// We add 'protect' as the second argument. This middleware will run
// before the getUserProfile function is executed.
router.get('/profile', protect, getUserProfile);
router.get('/is-vendor', protect, isVendor);


module.exports = router;
