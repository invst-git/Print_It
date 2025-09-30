// Import core libraries and modules
const express = require('express');
const pool = require('./config/db');

// Import route handlers
const userRoutes = require('./routes/userRoutes');
const vendorRoutes = require('./routes/vendorRoutes');
const orderRoutes = require('./routes/orderRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const adminRoutes = require('./routes/adminRoutes');


// Initialize the Express application
const app = express();
const PORT = 5000;

// --- Core Middleware ---
app.use(express.json());

// --- API Routes ---
app.use('/api/users', userRoutes);
app.use('/api/vendors', vendorRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/admin', adminRoutes); // Add this line

app.use('/uploads', express.static('uploads'));
app.use('/api/orders', require('./routes/orderRoutes'));

// --- Root Route ---
app.get('/', (req, res) => {
  res.send('Hello, the Print Service API is running!');
});

// --- Conditional Server Start ---
// This check ensures that the server only starts listening on a port
// when the file is run directly (e.g., with 'node index.js' or 'npm start'),
// and NOT when it is imported by another file (like our test file).
if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
  });
}

// Export the app for testing purposes
module.exports = app;
