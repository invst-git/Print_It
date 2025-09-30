import React, { useState } from 'react';
import api from '../api/api';
import { toast } from 'react-toastify';
import { useNavigate } from 'react-router-dom';

// Import Icons
import AlternateEmailIcon from '@mui/icons-material/AlternateEmail';
import LockIcon from '@mui/icons-material/Lock';

const Register = () => {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({ email: '', password: '' });
  const navigate = useNavigate();
  const { email, password } = formData;

  const onChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/users/register', formData);
      toast.success('Registration successful! Redirecting to login...');
      navigate('/login');
    } catch (err) {
      const message = err.response?.data?.message || 'Registration failed.';
      toast.error(`Error: ${message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form className="form" onSubmit={onSubmit}>
      <p id="heading">Create an Account</p>
      <div className="field">
        <AlternateEmailIcon className="input-icon" />
        <input
          autoComplete="off"
          placeholder="Email Address"
          className="input-field"
          type="email"
          name="email"
          value={email}
          onChange={onChange}
          required
          disabled={loading}
        />
      </div>
      <div className="field">
        <LockIcon className="input-icon" />
        <input
          placeholder="Password (min. 6 characters)"
          className="input-field"
          type="password"
          name="password"
          value={password}
          onChange={onChange}
          required
          minLength="6"
          disabled={loading}
        />
      </div>
      <div className="btn">
        <button className="button1" type="submit" disabled={loading}>
          {loading ? 'Registering...' : 'Sign Up'}
        </button>
      </div>
    </form>
  );
};

export default Register;
