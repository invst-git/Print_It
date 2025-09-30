import React, { useState, useEffect, useContext } from 'react';
import api from '../api/api'; // 1. Import the centralized 'api' instance
import { AuthContext } from '../context/AuthContext';
import { toast } from 'react-toastify';

// Import Material UI components
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Typography,
  Button,
  Box,
  CircularProgress,
  Link
} from '@mui/material';

const AdminPage = () => {
  const { isAuthenticated } = useContext(AuthContext); // Use isAuthenticated to trigger fetch
  const [pendingVendors, setPendingVendors] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchPendingVendors = async () => {
    try {
      // 2. Use the 'api' instance. No manual headers needed.
      const res = await api.get('/admin/pending-vendors');
      setPendingVendors(res.data);
    } catch (err) {
      // Interceptor handles 401 errors. This catches others.
      console.error('Error fetching pending vendors:', err);
      toast.error('Could not fetch pending vendors.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      fetchPendingVendors();
    }
  }, [isAuthenticated]);

  const handleApproveVendor = async (vendorId) => {
    try {
      // 3. Use 'api' instance
      await api.put(`/admin/vendors/${vendorId}/approve`, {});
      toast.success(`Vendor #${vendorId} approved successfully!`);
      fetchPendingVendors();
    } catch (err) {
      console.error('Error approving vendor:', err);
      toast.error('Failed to approve vendor.');
    }
  };

  const handleRejectVendor = async (vendorId) => {
    try {
      // 4. Use 'api' instance
      await api.put(`/admin/vendors/${vendorId}/reject`, {});
      toast.info(`Vendor #${vendorId} has been rejected.`);
      fetchPendingVendors();
    } catch (err) {
      console.error('Error rejecting vendor:', err);
      toast.error('Failed to reject vendor.');
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box>
      <Typography variant="h4" component="h1" gutterBottom>Admin Panel: Approve Vendors</Typography>
      {pendingVendors.length === 0 ? (
        <Typography>No vendors are currently pending approval.</Typography>
      ) : (
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Business Name</TableCell>
                <TableCell>Contact</TableCell>
                <TableCell>Address</TableCell>
                <TableCell>ID Proofs</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {pendingVendors.map((vendor) => (
                <TableRow key={vendor.vendor_id} hover>
                  <TableCell>{vendor.business_name}</TableCell>
                  <TableCell>{vendor.contact_email}<br/>{vendor.contact_phone}</TableCell>
                  <TableCell>{vendor.address}</TableCell>
                  <TableCell>
                    <Link href={`http://localhost:5000/${vendor.id_proof_path_1}`} target="_blank" rel="noopener noreferrer">Proof 1</Link>
                    <br/>
                    <Link href={`http://localhost:5000/${vendor.id_proof_path_2}`} target="_blank" rel="noopener noreferrer">Proof 2</Link>
                  </TableCell>
                  <TableCell align="right">
                    <Button variant="contained" color="success" onClick={() => handleApproveVendor(vendor.vendor_id)} sx={{ mr: 1 }}>
                      Approve
                    </Button>
                    <Button variant="contained" color="error" onClick={() => handleRejectVendor(vendor.vendor_id)}>
                      Reject
                    </Button>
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

export default AdminPage;
