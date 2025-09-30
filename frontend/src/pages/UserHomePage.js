import React, { useState, useEffect } from 'react';
import api from '../api/api';
import OrderForm from '../components/OrderForm';
import VendorCard from '../components/VendorCard'; // Import our new custom card component

// Import Material UI components for layout and the modal
import {
  Box, Container, Typography, Grid, CircularProgress, Dialog, 
  DialogTitle, DialogContent, IconButton
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';

const UserHomePage = () => {
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedVendor, setSelectedVendor] = useState(null);

  useEffect(() => {
    const fetchVendors = async () => {
      try {
        const res = await api.get('/vendors');
        setVendors(res.data);
      } catch (err) {
        console.error("Could not fetch vendors", err);
      } finally {
        setLoading(false);
      }
    };
    fetchVendors();
  }, []);

  const handleOpenModal = (vendor) => {
    setSelectedVendor(vendor);
    setModalOpen(true);
  };

  const handleCloseModal = () => {
    setModalOpen(false);
    setSelectedVendor(null);
  };

  if (loading) return <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}><CircularProgress /></Box>;

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Typography variant="h4" component="h1" gutterBottom sx={{ textAlign: 'center', mb: 5 }}>
        Available Vendors
      </Typography>
      
      {/* The Grid now renders our new VendorCard component */}
      <Grid container spacing={4} justifyContent="center">
        {vendors.map((vendor) => (
          <Grid item key={vendor.vendor_id}>
            <VendorCard 
              vendor={vendor} 
              onOrderNowClick={handleOpenModal} 
            />
          </Grid>
        ))}
      </Grid>

      {/* The modal logic remains the same */}
      <Dialog open={modalOpen} onClose={handleCloseModal} fullWidth maxWidth="lg">
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          Order from {selectedVendor?.business_name}
          <IconButton onClick={handleCloseModal}><CloseIcon /></IconButton>
        </DialogTitle>
        <DialogContent>
          {selectedVendor && <Box sx={{ pt: 2 }}><OrderForm preselectedVendor={selectedVendor} onOrderSuccess={handleCloseModal} /></Box>}
        </DialogContent>
      </Dialog>
    </Container>
  );
};

export default UserHomePage;
