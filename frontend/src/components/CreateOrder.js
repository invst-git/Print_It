import React from 'react';
import OrderForm from './OrderForm'; // Import the new reusable form
import { Container, Paper, Typography, Box } from '@mui/material';
import { useLocation } from 'react-router-dom';

const CreateOrder = () => {
  const location = useLocation();
  // Get the pre-selected vendor if it was passed via navigation
  const preselectedVendor = location.state?.selectedVendor || null;

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Paper elevation={3} sx={{ p: { xs: 2, md: 3 } }}>
        <Box>
          <Typography variant="h4" component="h1" gutterBottom>
            Create a New Print Order
          </Typography>
          <OrderForm preselectedVendor={preselectedVendor} />
        </Box>
      </Paper>
    </Container>
  );
};

export default CreateOrder;
