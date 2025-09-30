import React, { useState, useEffect, useContext } from 'react';
import api from '../api/api'; // 1. Import the centralized 'api' instance
import { AuthContext } from '../context/AuthContext';
import { toast } from 'react-toastify';

// Import Material UI components
import {
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper,
  Typography, Button, Box, CircularProgress, TextField, Chip
} from '@mui/material';

const VendorDashboardPage = () => {
  const { isAuthenticated } = useContext(AuthContext);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [verifyForm, setVerifyForm] = useState({ order_id: '', pickup_code: '' });

  const fetchVendorOrders = async () => {
    setLoading(true);
    try {
      // 2. Use the 'api' instance. No manual headers needed.
      const res = await api.get('/vendors/orders');
      setOrders(res.data);
    } catch (err) {
      console.error('Error fetching vendor orders:', err);
      toast.error('Could not fetch your orders.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      fetchVendorOrders();
    }
  }, [isAuthenticated]);

  const handleUpdateStatus = async (orderId, newStatus) => {
    try {
      // 3. Use 'api' instance
      const res = await api.put(`/orders/${orderId}/status`, { status: newStatus });
      setOrders(orders.map((order) => order.order_id === orderId ? res.data.order : order));
      toast.success(`Order #${orderId} has been updated to ${newStatus}.`);
    } catch (err) {
      console.error('Error updating order status:', err);
      toast.error('Failed to update order status.');
    }
  };

  const handleVerifyFormChange = (e) => {
    setVerifyForm({ ...verifyForm, [e.target.name]: e.target.value });
  };

  const handleVerifySubmit = async (e) => {
    e.preventDefault();
    if (!verifyForm.order_id || !verifyForm.pickup_code) {
      toast.error("Please enter both Order ID and Pickup Code.");
      return;
    }
    try {
      // 4. Use 'api' instance
      await api.post('/vendors/orders/verify-pickup', verifyForm);
      toast.success(`Order #${verifyForm.order_id} has been marked as completed!`);
      setVerifyForm({ order_id: '', pickup_code: '' });
      fetchVendorOrders();
    } catch (err) {
      const message = err.response ? err.response.data.message : 'Verification failed.';
      toast.error(`Error: ${message}`);
    }
  };

  const getStatusChipColor = (status) => {
    switch (status) {
      case 'completed': return 'success';
      case 'in_progress':
      case 'awaiting_pickup': return 'warning';
      case 'rejected': return 'error';
      default: return 'default';
    }
  };

  if (loading) return <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}><CircularProgress /></Box>;

  return (
    <Box>
      <Paper sx={{ p: 2, mb: 4 }}>
        <Typography variant="h5" component="h2" gutterBottom>Complete an Order</Typography>
        <Box component="form" onSubmit={handleVerifySubmit} sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
          <TextField name="order_id" label="Order ID" value={verifyForm.order_id} onChange={handleVerifyFormChange} required size="small" />
          <TextField name="pickup_code" label="Customer Pickup Code" value={verifyForm.pickup_code} onChange={handleVerifyFormChange} required size="small" />
          <Button type="submit" variant="contained">Verify & Complete</Button>
        </Box>
      </Paper>

      <Typography variant="h4" component="h1" gutterBottom>Incoming Orders</Typography>
      {orders.length === 0 ? (
        <Typography>You have no incoming orders.</Typography>
      ) : (
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Order ID</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Requirements</TableCell>
                <TableCell>Price</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {orders.map((order) => (
                <TableRow key={order.order_id} hover>
                  <TableCell>#{order.order_id}</TableCell>
                  <TableCell>
                    <Chip label={order.order_status.replace(/_/g, ' ').toUpperCase()} color={getStatusChipColor(order.order_status)} size="small" />
                  </TableCell>
                  <TableCell>{JSON.stringify(order.print_requirements)}</TableCell>
                  <TableCell>₹{order.total_price}</TableCell>
                  <TableCell align="right">
                    {order.order_status === 'pending_acceptance' && (
                      <Box>


<Button 
  variant="contained" 
  color="success" 
  size="small" 
  sx={{ mr: 1 }} 
  onClick={() => handleUpdateStatus(order.order_id, 'awaiting_payment')} // Changed from 'in_progress'
>
  Accept
</Button>
                        <Button variant="outlined" color="error" size="small" onClick={() => handleUpdateStatus(order.order_id, 'rejected')}>Reject</Button>
                      </Box>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Box>
  );
};

export default VendorDashboardPage;
