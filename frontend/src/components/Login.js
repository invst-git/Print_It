import React, { useState, useContext } from 'react';
import api from '../api/api';
import { AuthContext } from '../context/AuthContext';
import { toast } from 'react-toastify';
import { useNavigate } from 'react-router-dom';

// Import Icons
import AlternateEmailIcon from '@mui/icons-material/AlternateEmail';
import LockIcon from '@mui/icons-material/Lock';

const Login = () => {
  const { dispatch } = useContext(AuthContext);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const [formData, setFormData] = useState({ email: '', password: '' });
  const { email, password } = formData;

  const onChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.post('/users/login', formData);
      dispatch({ type: 'LOGIN_SUCCESS', payload: { token: res.data.token } });
      toast.success('Login successful!');
    } catch (err) {
      const message = err.response?.data?.message || 'An error occurred';
      toast.error(`Error: ${message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form className="form" onSubmit={onSubmit}>
      <p id="heading">Login</p>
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
          placeholder="Password"
          className="input-field"
          type="password"
          name="password"
          value={password}
          onChange={onChange}
          required
          disabled={loading}
        />
      </div>
      <div className="btn">
        <button className="button1" type="submit" disabled={loading}>
          {loading ? 'Logging in...' : 'Login'}
        </button>
        <button className="button2" type="button" onClick={() => navigate('/signup')}>
          Sign Up
        </button>
      </div>
    </form>
  );
};

export default Login;
