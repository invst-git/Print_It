import React, { useState, useEffect } from 'react';
import api from '../api/api';
import { toast } from 'react-toastify';
import { useNavigate } from 'react-router-dom';
import { PDFDocument } from 'pdf-lib';

import {
  Button, Box, Typography, Grid, TextField, Select, MenuItem, FormControl, InputLabel,
  Card, CardContent, Divider, CircularProgress
} from '@mui/material';
import UploadFileIcon from '@mui/icons-material/UploadFile';

const OrderForm = ({ preselectedVendor = null, onOrderSuccess }) => {
  const navigate = useNavigate();

  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [file, setFile] = useState(null);
  const [fileLoading, setFileLoading] = useState(false);
  const [maxPages, setMaxPages] = useState(null);
  
  const [formData, setFormData] = useState({
    vendorId: '', copies: 1, printType: 'single_side',
    colorOption: 'bw', startPage: 1, endPage: 1,
  });

  const [priceDetails, setPriceDetails] = useState({
    totalPages: 1, basePrice: 0, serviceCharge: 4.5, totalPrice: 4.5,
  });

  useEffect(() => {
    const fetchVendors = async () => {
      try {
        const res = await api.get('/vendors');
        setVendors(res.data);
        if (preselectedVendor) {
          setFormData((prev) => ({ ...prev, vendorId: preselectedVendor.vendor_id }));
        } else if (res.data.length > 0) {
          setFormData((prev) => ({ ...prev, vendorId: res.data[0].vendor_id }));
        }
      } catch (err) {
        toast.error("Could not fetch vendors.");
      } finally {
        setLoading(false);
      }
    };
    fetchVendors();
  }, [preselectedVendor]);

  useEffect(() => {
    const { copies, printType, colorOption, startPage, endPage } = formData;
    if (endPage < startPage) return;
    const totalPages = Math.max(0, endPage - startPage + 1);
    let perPageCharge = 0;
    if (colorOption === 'bw') perPageCharge = printType === 'single_side' ? 2 : 3;
    else perPageCharge = printType === 'single_side' ? 10 : 30;
    const basePrice = totalPages * copies * perPageCharge;
    const serviceCharge = 4.5;
    const totalPrice = basePrice + serviceCharge;
    setPriceDetails({ totalPages, basePrice, serviceCharge, totalPrice });
  }, [formData]);

  const onChange = (e) => {
    const { name, value } = e.target;
    let numValue = value;
    if (['startPage', 'endPage', 'copies'].includes(name)) {
      numValue = parseInt(value, 10) || 1;
      if (maxPages && (name === 'startPage' || name === 'endPage') && numValue > maxPages) {
        numValue = maxPages;
      }
    }
    setFormData({ ...formData, [name]: numValue });
  };

  const onFileChange = async (e) => {
    const selectedFile = e.target.files[0];
    if (!selectedFile || selectedFile.type !== 'application/pdf') {
      toast.error("Please upload a PDF file.");
      return;
    }
    setFile(selectedFile);
    setFileLoading(true);
    try {
      const arrayBuffer = await selectedFile.arrayBuffer();
      const pdfDoc = await PDFDocument.load(arrayBuffer);
      const pageCount = pdfDoc.getPageCount();
      setMaxPages(pageCount);
      setFormData(prev => ({ ...prev, startPage: 1, endPage: pageCount }));
      toast.success(`Document loaded with ${pageCount} pages.`);
    } catch (err) {
      toast.error("Could not read the PDF file.");
      setFile(null);
    } finally {
      setFileLoading(false);
    }
  };

  // --- DEFINITIVE FIX: The onSubmit function is now correctly placed inside the component ---
  const onSubmit = async (e) => {
    e.preventDefault();
    if (!file) { toast.error("Please select a file to upload."); return; }
    if (formData.endPage < formData.startPage) { toast.error("End Page cannot be less than Start Page."); return; }
    if (maxPages && (formData.startPage > maxPages || formData.endPage > maxPages)) {
      toast.error(`Page range cannot exceed the document's page count of ${maxPages}.`);
      return;
    }
    
    setSubmitting(true);
    const orderPayload = {
      vendor_id: formData.vendorId,
      print_requirements: {
        copies: formData.copies, print_type: formData.printType,
        color_option: formData.colorOption, page_range: `${formData.startPage}-${formData.endPage}`,
      },
      total_price: priceDetails.totalPrice,
    };
    
    try {
        const res = await api.post('/orders', orderPayload);
        const newOrderId = res.data.order_id;
        
        const fileFormData = new FormData();
        fileFormData.append('document', file);
        
        await api.post(`/orders/${newOrderId}/upload`, fileFormData, {
            headers: { 'Content-Type': 'multipart/form-data' }
        });

        toast.success('Your order has been placed and is awaiting vendor approval!');
        
        // This navigation logic now correctly aligns with your workflow.
        if (onOrderSuccess) {
            onOrderSuccess(); // This will close the modal.
        }
        navigate('/my-orders');

    } catch (err) {
        const message = err.response?.data?.message || 'Could not create order.';
        toast.error(`Error: ${message}`);
    } finally {
        // This will now be reached correctly, stopping the loading spinner.
        setSubmitting(false);
    }
  };

  if (loading) return <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}><CircularProgress /></Box>;

  return (
    <Box component="form" onSubmit={onSubmit}>
      <Grid container spacing={4}>
        {/* Left Column: Form Inputs */}
        <Grid item xs={12} md={7}>
          <FormControl fullWidth margin="normal" disabled={submitting || preselectedVendor}>
            <InputLabel id="vendor-select-label">Select Vendor</InputLabel>
            <Select labelId="vendor-select-label" name="vendorId" value={formData.vendorId} label="Select Vendor" onChange={onChange}>
              {vendors.map((v) => <MenuItem key={v.vendor_id} value={v.vendor_id}>{v.business_name}</MenuItem>)}
            </Select>
          </FormControl>
          <TextField type="number" name="copies" label="Number of Copies" value={formData.copies} onChange={onChange} fullWidth margin="normal" inputProps={{ min: 1 }} disabled={submitting} />
          <Grid container spacing={2}>
            <Grid item xs={6}><FormControl fullWidth margin="normal" disabled={submitting}><InputLabel>Print Type</InputLabel><Select name="printType" value={formData.printType} label="Print Type" onChange={onChange}><MenuItem value="single_side">Single Side</MenuItem><MenuItem value="double_side">Double Side</MenuItem></Select></FormControl></Grid>
            <Grid item xs={6}><FormControl fullWidth margin="normal" disabled={submitting}><InputLabel>Color Option</InputLabel><Select name="colorOption" value={formData.colorOption} label="Color Option" onChange={onChange}><MenuItem value="bw">Black & White</MenuItem><MenuItem value="color">Color</MenuItem></Select></FormControl></Grid>
          </Grid>
          <Button variant="outlined" component="label" fullWidth startIcon={<UploadFileIcon />} sx={{ mt: 2 }} disabled={submitting}>
            {fileLoading ? 'Reading PDF...' : (file ? file.name : 'Upload PDF Document')}
            <input type="file" hidden onChange={onFileChange} accept="application/pdf" />
          </Button>
          <Grid container spacing={2} alignItems="center" sx={{ mt: 1 }}>
            <Grid item xs={5}><TextField type="number" name="startPage" label="Start Page" value={formData.startPage} onChange={onChange} fullWidth margin="normal" inputProps={{ min: 1, max: maxPages || undefined }} disabled={!file || submitting} /></Grid>
            <Grid item xs={2} sx={{ textAlign: 'center' }}><Typography>to</Typography></Grid>
            <Grid item xs={5}><TextField type="number" name="endPage" label="End Page" value={formData.endPage} onChange={onChange} fullWidth margin="normal" inputProps={{ min: 1, max: maxPages || undefined }} disabled={!file || submitting} /></Grid>
          </Grid>
        </Grid>
        {/* Right Column: Order Summary */}
        <Grid item xs={12} md={5}>
          <Card variant="outlined">
            <CardContent>
              <Typography variant="h5" component="div" gutterBottom>Order Summary</Typography>
              <Divider sx={{ my: 2 }} />
              <Box display="flex" justifyContent="space-between" mb={1}><Typography color="text.secondary">Total Pages:</Typography><Typography>{priceDetails.totalPages}</Typography></Box>
              <Box display="flex" justifyContent="space-between" mb={1}><Typography color="text.secondary">Base Price:</Typography><Typography>₹{priceDetails.basePrice.toFixed(2)}</Typography></Box>
              <Box display="flex" justifyContent="space-between" mb={2}><Typography color="text.secondary">Service Charge:</Typography><Typography>₹{priceDetails.serviceCharge.toFixed(2)}</Typography></Box>
              <Divider sx={{ my: 2 }} />
              <Box display="flex" justifyContent="space-between" alignItems="center">
                <Typography variant="h6">Total Amount:</Typography>
                <Typography variant="h6" color="primary">₹{priceDetails.totalPrice.toFixed(2)}</Typography>
              </Box>
              <Button type="submit" variant="contained" fullWidth sx={{ mt: 3 }} disabled={submitting || !file}>
                {submitting ? <CircularProgress size={24} color="inherit" /> : 'Submit Order'}
              </Button>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};

export default OrderForm;
