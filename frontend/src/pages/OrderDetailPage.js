import React, { useState, useEffect, useContext } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/api';
import { AuthContext } from '../context/AuthContext';
import { toast } from 'react-toastify';

// Import Material UI components for a professional layout
import { Container, Paper, Typography, Box, CircularProgress, Divider, Chip, Button } from '@mui/material';

const OrderDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useContext(AuthContext); // Use user for pre-filling payment info
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  // --- Payment Logic is now integrated directly into this component ---
  const loadScript = (src) => {
    return new Promise((resolve) => {
      const script = document.createElement('script');
      script.src = src;
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const handlePayment = async () => {
    const res = await loadScript('https://checkout.razorpay.com/v1/checkout.js');
    if (!res) {
      toast.error('Razorpay SDK failed to load. Are you online?');
      return;
    }

    try {
      const { data: razorpayOrder } = await api.post(`/orders/${order.order_id}/create-payment-order`);

      const options = {
        key: process.env.REACT_APP_RAZORPAY_KEY_ID,
        amount: razorpayOrder.amount,
        currency: razorpayOrder.currency,
        name: "Print It",
        description: `Payment for Order #${order.order_id}`,
        order_id: razorpayOrder.id,
        handler: async function (response) {
          try {
            await api.post('/orders/verify-payment', {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              order_id: order.order_id,
            });
            toast.success("Payment successful! Your order is now being processed.");
            navigate(0); // Refreshes the current page to show the new status
          } catch (error) {
            toast.error("Payment verification failed. Please contact support.");
          }
        },
        prefill: {
          name: user?.name || 'Customer',
          email: user?.email,
        },
        theme: {
          color: "#212121"
        }
      };

      const paymentObject = new window.Razorpay(options);
      paymentObject.open();
      
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not initiate payment.');
    }
  };
  // --- End of Integrated Payment Logic ---

  useEffect(() => {
    const fetchOrderDetails = async () => {
      if (!isAuthenticated) return;
      try {
        const res = await api.get(`/orders/${id}`);
        setOrder(res.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchOrderDetails();
  }, [id, isAuthenticated]);

  const getStatusChipColor = (status) => {
    switch (status) {
      case 'completed': return 'success';
      case 'in_progress':
      case 'pending_acceptance':
      case 'awaiting_pickup': return 'warning';
      case 'awaiting_payment': return 'info';
      case 'rejected': return 'error';
      default: return 'default';
    }
  };

  if (loading) return <Box sx={{ display: 'flex', justifyContent: 'center', mt: 5 }}><CircularProgress /></Box>;
  if (!order) return <Typography variant="h5" align="center" sx={{ mt: 5 }}>Order not found.</Typography>;

  return (
    <Container maxWidth="md" sx={{ mt: 4, mb: 4 }}>
      <Paper elevation={3} sx={{ p: { xs: 2, md: 4 } }}>
        <Typography variant="h4" component="h1" gutterBottom>
          Order Details
        </Typography>
        <Divider sx={{ mb: 3 }} />
        
        <Box sx={{ mb: 2 }}>
          <Typography variant="h6">Order ID: #{order.order_id}</Typography>
          <Chip 
            label={order.order_status.replace(/_/g, ' ').toUpperCase()}
            color={getStatusChipColor(order.order_status)}
            sx={{ mt: 1 }}
          />
        </Box>
        
        <Typography variant="body1" sx={{ mb: 2 }}><strong>Total Price:</strong> ₹{order.total_price}</Typography>
        <Divider sx={{ mb: 3 }} />

        {/* --- Corrected conditional rendering using the integrated handlePayment function --- */}
        {order.order_status === 'awaiting_payment' && (
          <Box sx={{ mt: 2, p: 2, bgcolor: 'primary.main', color: 'white', borderRadius: 1 }}>
            <Typography variant="h6">Action Required</Typography>
            <Typography sx={{ mb: 2 }}>The vendor has accepted your order. Please complete the payment to proceed.</Typography>
            <Button 
              variant="contained" 
              onClick={handlePayment} 
              sx={{ bgcolor: 'white', color: 'primary.main', '&:hover': { bgcolor: '#e0e0e0' } }}
            >
              Pay Now (₹{order.total_price})
            </Button>
          </Box>
        )}

        {order.order_status === 'awaiting_pickup' && order.pickup_code && (
          <Box sx={{ mt: 2, p: 2, border: '2px solid green', borderRadius: 1 }}>
            <Typography variant="h6">Your Pickup Code</Typography>
            <Typography sx={{ fontSize: '2rem', fontWeight: 'bold' }}>
              {order.pickup_code}
            </Typography>
          </Box>
        )}
      </Paper>
    </Container>
  );
};

export default OrderDetailPage;
