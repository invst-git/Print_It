import React, { useState, useEffect } from 'react';
import api from '../api/api'; // Use the corrected api instance
import { useNavigate } from 'react-router-dom';

// Import Material UI components for a professional layout
import {
  Container, Paper, Typography, Box, CircularProgress, Chip, Button,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow
} from '@mui/material';

const MyOrders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    // This hook will now run once on component mount, which is correct.
    const fetchOrders = async () => {
      try {
        // This now correctly calls GET /api/orders
        const res = await api.get('/orders'); 
        setOrders(res.data);
      } catch (err) {
        console.error('Error fetching orders:', err);
      } finally {
        setLoading(false); // This will now always be called.
      }
    };

    fetchOrders();
  }, []); // The empty dependency array ensures this runs only once.

  const getStatusChipColor = (status) => {
    switch (status) {
      case 'completed': return 'success';
      case 'in_progress': case 'pending_acceptance': case 'awaiting_pickup': return 'warning';
      case 'awaiting_payment': return 'info';
      case 'rejected': return 'error';
      default: return 'default';
    }
  };

  if (loading) {
    return <Box sx={{ display: 'flex', justifyContent: 'center', mt: 5 }}><CircularProgress /></Box>;
  }

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Typography variant="h4" component="h1" gutterBottom>My Orders</Typography>
      {orders.length === 0 ? (
        <Paper sx={{ p: 3, textAlign: 'center' }}>
          <Typography variant="h6">You have no orders yet.</Typography>
          <Button variant="contained" sx={{ mt: 3 }} onClick={() => navigate('/')}>Back to Dashboard</Button>
        </Paper>
      ) : (
        <TableContainer component={Paper} elevation={3}>
          <Table sx={{ minWidth: 650 }}>
            <TableHead>
              <TableRow>
                <TableCell>Order ID</TableCell><TableCell>Date</TableCell><TableCell>Status</TableCell>
                <TableCell align="right">Total Price</TableCell><TableCell align="center">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {orders.map((order) => (
                <TableRow key={order.order_id} hover>
                  <TableCell>#{order.order_id}</TableCell>
                  <TableCell>{new Date(order.created_at).toLocaleDateString()}</TableCell>
                  <TableCell>
                    <Chip label={order.order_status.replace(/_/g, ' ').toUpperCase()} color={getStatusChipColor(order.order_status)} size="small" />
                  </TableCell>
                  <TableCell align="right">₹{order.total_price}</TableCell>
                  <TableCell align="center">
                    <Button variant="outlined" size="small" onClick={() => navigate(`/order/${order.order_id}`)}>View Details</Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Container>
  );
};

export default MyOrders;
