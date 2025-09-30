import React from 'react';
import { Container } from '@mui/material';
import Login from '../components/Login';
import '../styles/FormStyles.css'; // Import the new CSS

const LoginPage = () => (
  <div className="form-container">
    <Login />
  </div>
);

export default LoginPage;
