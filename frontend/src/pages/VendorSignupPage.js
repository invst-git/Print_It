import React, { useState } from 'react';
import api from '../api/api';
import { toast } from 'react-toastify';
import { useNavigate } from 'react-router-dom';
import '../styles/FormStyles.css'; // Import the new CSS

// Import Icons
import PersonIcon from '@mui/icons-material/Person';
import BusinessIcon from '@mui/icons-material/Business';
import PhoneIcon from '@mui/icons-material/Phone';
import AlternateEmailIcon from '@mui/icons-material/AlternateEmail';
import LockIcon from '@mui/icons-material/Lock';
import HomeIcon from '@mui/icons-material/Home';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';

const VendorSignupPage = () => {
  const [formData, setFormData] = useState({
    vendorName: '', businessName: '', phone: '',
    email: '', password: '', address: '',
  });
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const onChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });
  const onFileChange = (e) => setFiles(e.target.files);

  const onSubmit = async (e) => {
    e.preventDefault();
    if (files.length !== 2) {
      toast.error("Please upload exactly two ID proof documents.");
      return;
    }
    setLoading(true);
    const submissionData = new FormData();
    Object.keys(formData).forEach(key => submissionData.append(key, formData[key]));
    submissionData.append('idProofs', files[0]);
    submissionData.append('idProofs', files[1]);

    try {
      await api.post('/vendors/register', submissionData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      toast.success('Registration submitted! You will receive an email once reviewed.');
      navigate('/');
    } catch (err) {
      const message = err.response?.data?.message || 'Registration failed.';
      toast.error(`Error: ${message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="form-container">
      <form className="form" onSubmit={onSubmit}>
        <p id="heading">Register as a Vendor</p>
        <div className="field"><PersonIcon className="input-icon" /><input name="vendorName" placeholder="Your Full Name" className="input-field" onChange={onChange} required /></div>
        <div className="field"><BusinessIcon className="input-icon" /><input name="businessName" placeholder="Business Name" className="input-field" onChange={onChange} required /></div>
        <div className="field"><PhoneIcon className="input-icon" /><input name="phone" placeholder="Phone Number" className="input-field" type="tel" onChange={onChange} required /></div>
        <div className="field"><AlternateEmailIcon className="input-icon" /><input name="email" placeholder="Email Address" className="input-field" type="email" onChange={onChange} required /></div>
        <div className="field"><LockIcon className="input-icon" /><input name="password" placeholder="Password (min. 6 characters)" className="input-field" type="password" minLength="6" onChange={onChange} required /></div>
        <div className="field"><HomeIcon className="input-icon" /><input name="address" placeholder="Location Address" className="input-field" onChange={onChange} required /></div>
        
        <label className="file-upload-button" style={{ marginTop: '1em' }}>
          <CloudUploadIcon />
          &nbsp; Upload ID Proofs
          <input type="file" hidden multiple onChange={onFileChange} />
        </label>
        <p className="caption-text">{files.length} file(s) selected. Please select two (Aadhar & PAN).</p>

        <div className="btn" style={{ justifyContent: 'center' }}>
          <button className="button1" type="submit" disabled={loading}>
            {loading ? 'Submitting...' : 'Submit Application'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default VendorSignupPage;
