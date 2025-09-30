import React, { useContext } from 'react';
import api from '../api/api';
import { AuthContext } from '../context/AuthContext';
import { toast } from 'react-toastify';
import { Button } from '@mui/material';

const PaymentButton = ({ order }) => {
  const { user } = useContext(AuthContext);

  const handlePayment = async () => {
    try {
      // 1. Create a payment order on our backend
      const { data: razorpayOrder } = await api.post(`/orders/${order.order_id}/create-payment-order`);

      // 2. Configure the Razorpay checkout options
      const options = {
        key: process.env.REACT_APP_RAZORPAY_KEY_ID, // Your public Razorpay Key ID
        amount: razorpayOrder.amount,
        currency: razorpayOrder.currency,
        name: "Print It",
        description: `Payment for Order #${order.order_id}`,
        order_id: razorpayOrder.id,
        handler: async function (response) {
          // 3. This function runs after a successful payment
          try {
            await api.post('/orders/verify-payment', {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              order_id: order.order_id,
            });
            toast.success("Payment successful! Your order is now in progress.");
            // Reload the page to show the updated order status
            window.location.reload();
          } catch (error) {
            toast.error("Payment verification failed. Please contact support.");
          }
        },
        prefill: {
          name: user.name || 'Customer', // Prefill user details
          email: user.email,
        },
        theme: {
          color: "#212121" // Match our app's theme
        }
      };

      // 4. Open the Razorpay checkout pop-up
      const rzp1 = new window.Razorpay(options);
      rzp1.open();
      
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not initiate payment.');
    }
  };

  return (
    <Button variant="contained" onClick={handlePayment}>
      Pay Now
    </Button>
  );
};

export default PaymentButton;
