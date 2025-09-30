// Import the database pool and bcryptjs library
const jwt = require('jsonwebtoken');
const pool = require('../config/db');
const bcrypt = require('bcryptjs');

// @desc    Register a new user
// @route   POST /api/users/register
// @access  Public
const registerUser = async (req, res) => {
  // Get email and password from the request body
  const { email, password } = req.body;

  // 1. Validation: Check if email and password are provided
  if (!email || !password) {
    return res.status(400).json({ message: 'Please provide an email and password.' });
  }

  try {
    // 2. Check if user already exists
    const userExists = await pool.query('SELECT * FROM Users WHERE email = $1', [email]);
    if (userExists.rows.length > 0) {
      return res.status(400).json({ message: 'User with this email already exists.' });
    }

    // 3. Hash the password
    const salt = await bcrypt.genSalt(10); // Generate a salt
    const password_hash = await bcrypt.hash(password, salt); // Create the hash

    // 4. Insert the new user into the database
    const newUser = await pool.query(
      'INSERT INTO Users (email, password_hash) VALUES ($1, $2) RETURNING user_id, email, created_at',
      [email, password_hash]
    );

    // 5. Send a success response
    res.status(201).json({
      message: 'User registered successfully!',
      user: newUser.rows[0],
    });

  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
};


// @desc    Authenticate a user (login) and get a token
// @route   POST /api/users/login
// @access  Public
// In backend/controllers/userController.js

// @desc    Authenticate a user & get token
// @route   POST /api/users/login
// @access  Public
const loginUser = async (req, res) => {
  const { email, password } = req.body;

  try {
    // Check for user by email
    const userResult = await pool.query('SELECT * FROM Users WHERE email = $1', [email]);
    if (userResult.rows.length === 0) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    const user = userResult.rows[0];

    // Check if password matches
    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    // --- THIS IS THE CORRECTED TOKEN GENERATION ---
    // The token payload MUST use the correct database column name: user.user_id
    const token = jwt.sign({ id: user.user_id }, process.env.JWT_SECRET, {
      expiresIn: '1h',
    });

    res.json({
      user_id: user.user_id,
      email: user.email,
      token: token,
    });

  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
};


// Add this function below loginUser
// @desc    Get user profile
// @route   GET /api/users/profile
// @access  Private
const getUserProfile = async (req, res) => {
  // req.user is populated by the protect middleware
  res.json({
    user_id: req.user.user_id,
    email: req.user.email,
    is_admin: req.user.is_admin // Send the admin status
  });
};

// @desc    Check if the current user is a vendor
// @route   GET /api/users/is-vendor
// @access  Private
const isVendor = async (req, res) => {
  const userId = req.user.user_id;
  try {
    const vendor = await pool.query('SELECT vendor_id, status FROM Vendors WHERE user_id = $1', [userId]);
    if (vendor.rows.length > 0) {
      // User is a vendor, return their vendor details
      res.json({ isVendor: true, vendorDetails: vendor.rows[0] });
    } else {
      // User is not a vendor
      res.json({ isVendor: false });
    }
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
};


// Export the function to be used in our routes
module.exports = {
  registerUser,
  loginUser,
  getUserProfile,
  isVendor,
};

