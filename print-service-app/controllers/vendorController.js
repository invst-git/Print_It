const pool = require('../config/db');
const bcrypt = require('bcryptjs');

const registerVendor = async (req, res) => {
  const client = await pool.connect();
  const { vendorName, businessName, phone, email, password, address } = req.body;
  try {
    if (!req.files || req.files.length !== 2) { return res.status(400).json({ message: 'Please upload exactly two ID proof documents.' }); }
    const [idProof1, idProof2] = req.files;
    const userExists = await client.query("SELECT * FROM Users WHERE email = $1", [email]);
    if (userExists.rows.length > 0) { return res.status(400).json({ message: 'A user with this email already exists.' }); }
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);
    const newUserResult = await client.query("INSERT INTO Users (email, password_hash, is_vendor) VALUES ($1, $2, TRUE) RETURNING user_id", [email, hashedPassword]);
    const userId = newUserResult.rows[0].user_id;
    await client.query(
      `INSERT INTO Vendors (user_id, business_name, contact_name, contact_email, contact_phone, address, id_proof_path_1, id_proof_path_2, status) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'pending_approval')`,
      [userId, businessName, vendorName, email, phone, address, idProof1.path, idProof2.path]
    );
    res.status(201).json({ message: 'Vendor registration successful! Your application is pending approval.' });
  } catch (err) {
    console.error('Error in registerVendor:', err.message);
    res.status(500).send('Server Error');
  } finally {
    client.release();
  }
};

const getActiveVendors = async (req, res) => {
  const client = await pool.connect();
  try {
    const vendors = await client.query("SELECT vendor_id, business_name, contact_email, contact_phone, address FROM Vendors WHERE status = 'active'");
    res.json(vendors.rows);
  } catch (err) {
    console.error('Error in getActiveVendors:', err.message);
    res.status(500).send('Server Error');
  } finally {
    client.release();
  }
};

const getVendorOrders = async (req, res) => {
  const client = await pool.connect();
  try {
    const vendorId = req.user.vendor_id;
    const orders = await client.query("SELECT * FROM Orders WHERE vendor_id = $1 ORDER BY created_at DESC", [vendorId]);
    res.json(orders.rows);
  } catch (err) {
    console.error('Error in getVendorOrders:', err.message);
    res.status(500).send('Server Error');
  } finally {
    client.release();
  }
};

const verifyPickupCode = async (req, res) => {
  const client = await pool.connect();
  const { order_id, pickup_code } = req.body;
  const vendorId = req.user.vendor_id;
  try {
    const orderResult = await client.query("SELECT * FROM Orders WHERE order_id = $1 AND vendor_id = $2", [order_id, vendorId]);
    if (orderResult.rows.length === 0) return res.status(404).json({ message: 'Order not found or not assigned to you.' });
    if (orderResult.rows[0].order_status !== 'awaiting_pickup') return res.status(400).json({ message: `Order is not awaiting pickup.` });

    const codeResult = await client.query("SELECT * FROM OrderCodes WHERE order_id = $1 AND verification_code = $2", [order_id, pickup_code]);
    if (codeResult.rows.length === 0) return res.status(400).json({ message: 'Invalid pickup code.' });
    if (codeResult.rows[0].expiry_time && new Date(codeResult.rows[0].expiry_time) < new Date()) return res.status(400).json({ message: 'This pickup code has expired.' });

    const updatedOrder = await client.query("UPDATE Orders SET order_status = 'completed' WHERE order_id = $1 RETURNING *", [order_id]);
    res.json({ message: 'Order successfully completed!', order: updatedOrder.rows[0] });
  } catch (err) {
    console.error('Error in verifyPickupCode:', err.message);
    res.status(500).send('Server Error');
  } finally {
    client.release();
  }
};

module.exports = { registerVendor, getActiveVendors, getVendorOrders, verifyPickupCode };
