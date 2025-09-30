const crypto = require('crypto');
const pool = require('../config/db');
const razorpay = require('../config/razorpay');
const { generateUniqueCode } = require('../utils/codeGenerator');
const { createInvoice } = require('../services/invoiceService');
const { sendEmail } = require('../services/emailService');

// @desc    Create a Razorpay payment order
// @route   POST /api/payments/order
// @access  Private
const createPaymentOrder = async (req, res) => {
  const { order_id } = req.body;
  const userId = req.user.user_id;

  try {
    const orderResult = await pool.query(
      'SELECT * FROM Orders WHERE order_id = $1 AND user_id = $2',
      [order_id, userId]
    );

    if (orderResult.rows.length === 0) {
      return res.status(404).json({ message: 'Order not found or you are not authorized.' });
    }
    
    const order = orderResult.rows[0];

    if (order.order_status !== 'in_progress') {
        return res.status(400).json({ message: `Order is not ready for payment. Status: ${order.order_status}` });
    }

    const options = {
      amount: Math.round(Number(order.total_price) * 100), 
      currency: 'INR',
      receipt: `receipt_order_${order.order_id}`,
    };

    const razorpayOrder = await razorpay.orders.create(options);
    
    if (!razorpayOrder) {
      return res.status(500).send('Error creating Razorpay order.');
    }

    res.status(200).json(razorpayOrder);

  } catch (err) {
    console.error("Error creating Razorpay order:", err);
    res.status(500).send('Server Error');
  }
};


// @desc    Verify payment and trigger post-payment actions
// @route   POST /api/payments/verify
// @access  Private
const verifyPayment = async (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature, order_id } = req.body;
  const body = razorpay_order_id + "|" + razorpay_payment_id;
  const expectedSignature = crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET).update(body.toString()).digest('hex');

  if (expectedSignature === razorpay_signature) {
    try {
      await pool.query("UPDATE Orders SET order_status = 'awaiting_pickup' WHERE order_id = $1", [order_id]);
      
      // --- THIS IS THE CORRECTED CODE BLOCK ---
      const pickupCode = generateUniqueCode();
      // Calculate expiry time (e.g., 24 hours from now)
      const expiryTime = new Date(Date.now() + 24 * 60 * 60 * 1000); 
      
      // Save the code AND the expiry time to the database
      await pool.query(
        'INSERT INTO OrderCodes (order_id, verification_code, expiry_time) VALUES ($1, $2, $3)',
        [order_id, pickupCode, expiryTime]
      );
      
      const invoiceDataResult = await pool.query(
        `SELECT o.*, u.email AS customer_email, v.business_name AS vendor_name, v.contact_email AS vendor_contact_email
         FROM Orders o JOIN Users u ON o.user_id = u.user_id JOIN Vendors v ON o.vendor_id = v.vendor_id
         WHERE o.order_id = $1`, [order_id]
      );

      if (invoiceDataResult.rows.length > 0) {
        const invoiceData = invoiceDataResult.rows[0];
        const pdfBytes = await createInvoice(invoiceData);
        const attachment = { filename: `invoice-${order_id}.pdf`, content: Buffer.from(pdfBytes), contentType: 'application/pdf' };
        
        await sendEmail({ to: invoiceData.customer_email, subject: `Invoice for your Print Order #${order_id}`, text: `Thank you! Please find your invoice attached.`, attachments: [attachment] });
        await sendEmail({ to: invoiceData.vendor_contact_email, subject: `New Paid Order #${order_id}`, text: `An order has been paid for. Invoice attached.`, attachments: [attachment] });
      }
      
      res.status(200).json({ message: 'Payment verified successfully.' });
      
    } catch (err) {
      console.error("Error during payment verification:", err.message);
      res.status(500).send('Server Error');
    }
  } else {
    res.status(400).json({ message: 'Invalid signature. Payment failed.' });
  }
};


module.exports = { 
  createPaymentOrder,
  verifyPayment,
};
