const pool = require('../config/db');
const Razorpay = require('razorpay');
const crypto = require('crypto');
const { sendEmail } = require('../services/emailService');
const { createInvoice } = require('../services/invoiceService');
let razorpay;
if (process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET) {
  razorpay = new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID, key_secret: process.env.RAZORPAY_KEY_SECRET });
} else {
  console.error("!!! RAZORPAY KEYS NOT FOUND. PAYMENT FEATURES WILL BE DISABLED. !!!");
}

const createOrder = async (req, res) => {
  const client = await pool.connect();
  const { vendor_id, print_requirements, total_price: clientPrice } = req.body;
  const userId = req.user.user_id;
  try {
    const { copies, print_type, color_option, page_range } = print_requirements;
    if (!copies || !print_type || !color_option || !page_range) { return res.status(400).json({ message: 'Missing print requirements.' }); }
    const [startPage, endPage] = page_range.split('-').map(Number);
    if (isNaN(startPage) || isNaN(endPage) || endPage < startPage) { return res.status(400).json({ message: 'Invalid page range.' }); }
    const totalPages = endPage - startPage + 1;
    let perPageCharge = 0;
    if (color_option === 'bw') { perPageCharge = print_type === 'single_side' ? 2 : 3; } 
    else if (color_option === 'color') { perPageCharge = print_type === 'single_side' ? 10 : 30; } 
    else { return res.status(400).json({ message: 'Invalid color option.' }); }
    const basePrice = totalPages * copies * perPageCharge;
    const serviceCharge = 4.5;
    const serverCalculatedPrice = basePrice + serviceCharge;
    if (Math.abs(serverCalculatedPrice - clientPrice) > 0.01) { return res.status(400).json({ message: `Price mismatch. Request rejected.` }); }
    
    const newOrder = await client.query(
      `INSERT INTO Orders (user_id, vendor_id, order_status, print_requirements, total_price) VALUES ($1, $2, 'pending_acceptance', $3, $4) RETURNING *`,
      [userId, vendor_id, print_requirements, serverCalculatedPrice]
    );
    res.status(201).json(newOrder.rows[0]);
  } catch (err) {
    console.error('Error in createOrder:', err.message);
    res.status(500).send('Server Error');
  } finally {
    client.release();
  }
};

const updateOrderStatus = async (req, res) => {
  const client = await pool.connect();
  const { status } = req.body;
  const { id: orderId } = req.params;
  const userId = req.user.user_id;
  try {
    if (!status) { return res.status(400).json({ message: 'Status is required.' }); }
    const vendorResult = await client.query('SELECT vendor_id FROM Vendors WHERE user_id = $1', [userId]);
    if (vendorResult.rows.length === 0) { return res.status(403).json({ message: 'User is not a vendor.' }); }
    const vendorId = vendorResult.rows[0].vendor_id;
    const orderResult = await client.query('SELECT * FROM Orders WHERE order_id = $1 AND vendor_id = $2', [orderId, vendorId]);
    if (orderResult.rows.length === 0) { return res.status(401).json({ message: 'Not authorized to update this order.' }); }
    const updatedOrder = await client.query('UPDATE Orders SET order_status = $1 WHERE order_id = $2 RETURNING *', [status, orderId]);
    res.status(200).json({ message: 'Order status updated successfully.', order: updatedOrder.rows[0] });
  } catch (err) {
    console.error('Error in updateOrderStatus:', err.message);
    res.status(500).send('Server Error');
  } finally {
    client.release();
  }
};

const getMyOrders = async (req, res) => {
  const client = await pool.connect();
  try {
    const orders = await client.query("SELECT * FROM Orders WHERE user_id = $1 ORDER BY created_at DESC", [req.user.user_id]);
    res.status(200).json(orders.rows);
  } catch (err) {
    console.error('Error in getMyOrders:', err.message);
    res.status(500).send('Server Error');
  } finally {
    client.release();
  }
};

const getOrderById = async (req, res) => {
  const client = await pool.connect();
  const { id: orderId } = req.params;
  const userId = req.user.user_id;
  try {
    const orderResult = await client.query('SELECT * FROM Orders WHERE order_id = $1 AND user_id = $2', [orderId, userId]);
    if (orderResult.rows.length === 0) { return res.status(404).json({ message: 'Order not found.' }); }
    const order = orderResult.rows[0];
    if (order.order_status === 'awaiting_pickup') {
      const codeResult = await client.query('SELECT verification_code FROM OrderCodes WHERE order_id = $1', [orderId]);
      if(codeResult.rows.length > 0) { order.pickup_code = codeResult.rows[0].verification_code; }
    }
    res.status(200).json(order);
  } catch (err) {
    console.error('Error in getOrderById:', err.message);
    res.status(500).send('Server Error');
  } finally {
    client.release();
  }
};

const uploadOrderFile = async (req, res) => {
  const client = await pool.connect();
  const { id: orderId } = req.params;
  const userId = req.user.user_id;
  try {
    const orderResult = await client.query('SELECT * FROM Orders WHERE order_id = $1 AND user_id = $2', [orderId, userId]);
    if (orderResult.rows.length === 0) { return res.status(404).json({ message: 'Order not found or you are not authorized.' }); }
    if (req.file) {
      const { filename, path, mimetype } = req.file;
      await client.query('INSERT INTO Files (order_id, file_name, file_path, mime_type) VALUES ($1, $2, $3, $4)', [orderId, filename, path, mimetype]);
      res.status(200).json({ message: 'File uploaded successfully!', filePath: `/${path}` });
    } else {
      res.status(400).json({ message: 'No file was uploaded.' });
    }
  } catch (err) {
    console.error('Error in uploadOrderFile:', err.message);
    res.status(500).send('Server Error');
  } finally {
    client.release();
  }
};

const createPaymentOrder = async (req, res) => {
  const client = await pool.connect();
  try {
    if (!razorpay) { return res.status(500).json({ message: "Payment system is not configured on the server." }); }
    const { orderId } = req.params;
    const userId = req.user.user_id;
    const orderResult = await client.query("SELECT total_price FROM Orders WHERE order_id = $1 AND user_id = $2 AND order_status = 'awaiting_payment'", [orderId, userId]);
    if (orderResult.rows.length === 0) { return res.status(404).json({ message: 'Order not found or not awaiting payment.' }); }
    const amount = orderResult.rows[0].total_price;
    const options = { amount: Math.round(amount * 100), currency: "INR", receipt: `receipt_printit_${orderId}` };
    const razorpayOrder = await razorpay.orders.create(options);
    res.status(200).json(razorpayOrder);
  } catch (error) {
    console.error('Error creating Razorpay order:', error);
    res.status(500).json({ message: 'Could not initiate payment.' });
  } finally {
    client.release();
  }
};

// Inside controllers/orderController.js

// Inside controllers/orderController.js

const verifyPayment = async (req, res) => {
  const client = await pool.connect();
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature, order_id } = req.body;
  try {
    if (!razorpay) { return res.status(500).json({ message: "Payment system is not configured." }); }
    const body = razorpay_order_id + "|" + razorpay_payment_id;
    const expectedSignature = crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET).update(body.toString()).digest('hex');
    if (expectedSignature !== razorpay_signature) { return res.status(400).json({ message: 'Invalid signature. Payment verification failed.' }); }

    // Start of the corrected logic
    const orderUpdateResult = await client.query("UPDATE Orders SET order_status = 'awaiting_pickup' WHERE order_id = $1 RETURNING *", [order_id]);
    const orderDetails = orderUpdateResult.rows[0];

    // --- DEFINITIVE FIX: Generate an 8-character alphanumeric code ---
    const pickupCode = crypto.randomBytes(4).toString('hex').toUpperCase();

    // Generate an expiration date (e.g., 24 hours from now)
    const expiryDate = new Date();
    expiryDate.setDate(expiryDate.getDate() + 1);

    // Update the INSERT query to include the new expiry_time
    await client.query(
      'INSERT INTO OrderCodes (order_id, verification_code, expiry_time) VALUES ($1, $2, $3)',
      [order_id, pickupCode, expiryDate]
    );
      
    // Get user and vendor emails to send the invoice
    const userResult = await client.query('SELECT email FROM Users WHERE user_id = $1', [orderDetails.user_id]);
    const vendorResult = await client.query('SELECT business_name, contact_email FROM Vendors WHERE vendor_id = $1', [orderDetails.vendor_id]);

    if (userResult.rows.length > 0 && vendorResult.rows.length > 0) {
      const invoiceData = { ...orderDetails, customer_email: userResult.rows[0].email, vendor_name: vendorResult.rows[0].business_name, vendor_contact_email: vendorResult.rows[0].contact_email };
      const pdfBytes = await createInvoice(invoiceData);
      await sendEmail({
        to: `${invoiceData.customer_email}, ${invoiceData.vendor_contact_email}`,
        subject: `Invoice & Pickup Code for Order #${order_id}`,
        text: `Your payment for order #${order_id} was successful! Your pickup code is: ${pickupCode}. Please find the attached invoice.`,
        attachments: [{ filename: `invoice_${order_id}.pdf`, content: Buffer.from(pdfBytes), contentType: 'application/pdf' }]
      });
    }

    res.status(200).json({ message: 'Payment verified successfully. Order is awaiting pickup.' });
  } catch (err) {
    console.error("Error during payment verification process:", err);
    res.status(500).send("Server error during payment verification.");
  } finally {
    client.release();
  }
};

module.exports = { createOrder, updateOrderStatus, getMyOrders, getOrderById, uploadOrderFile, createPaymentOrder, verifyPayment };
