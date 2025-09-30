import React from 'react';
import { useNavigate } from 'react-router-dom';
import '../styles/LandingPageStyles.css'; // This import remains for layout styles

// Import Material UI components
import { Box, Container, Typography, Grid } from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import SpeedIcon from '@mui/icons-material/Speed';
import SecurityIcon from '@mui/icons-material/Security';
import LoginIcon from '@mui/icons-material/Login';
import AppRegistrationIcon from '@mui/icons-material/AppRegistration';

const CustomButton = ({ text, tooltip, icon, onClick }) => (
  <button className="custom-button" onClick={onClick}>
    {icon}
    {text}
    <div className="tooltip">{tooltip}</div>
  </button>
);

const features = [
  { icon: <CheckCircleIcon className="feature-icon" />, title: 'Premium Quality', description: 'Crisp text and vibrant colors on high-quality paper for professional results, every time.' },
  { icon: <SpeedIcon className="feature-icon" />, title: 'Effortless & Fast', description: 'Our streamlined process takes you from upload to order in just a few minutes.' },
  { icon: <SecurityIcon className="feature-icon" />, title: 'Secure & Reliable', description: 'Your documents are handled with care, and your payments are always secure.' },
];

const LandingPage = () => {
  const navigate = useNavigate();

  return (
    <Box>
      {/* Hero Section */}
      <Box className="hero-section">
        {/* We now use the `variant` prop. This is the guaranteed fix. */}
        <Typography variant="heroLogoText">
          Print It
        </Typography>
        {/* We also use the `variant` prop for the message. */}
        <Typography variant="heroMessage">
          Your trusted destination for fast, premium, and effortless document printing—ready when you are.
        </Typography>

        <Box className="hero-buttons">
          <CustomButton text="Get Started" tooltip="Create an Account" icon={<AppRegistrationIcon />} onClick={() => navigate('/signup')} />
          <CustomButton text="Login" tooltip="Login to your Account" icon={<LoginIcon />} onClick={() => navigate('/login')} />
        </Box>
      </Box>

      {/* Features Section */}
      <Box className="features-section">
        <Container maxWidth="lg">
          <Grid container spacing={4} justifyContent="center">
            {features.map((feature) => (
              <Grid item key={feature.title} xs={12} sm={6} md={4}>
                <Box className="feature-card">
                  {feature.icon}
                  <Typography variant="h5" component="h3" gutterBottom>{feature.title}</Typography>
                  <Typography color="text.secondary">{feature.description}</Typography>
                </Box>
              </Grid>
            ))}
          </Grid>
        </Container>
      </Box>
      
      {/* Footer Section */}
      <Box className="footer-section" component="footer">
        <Typography variant="body1">&copy; 2025 Print It. All Rights Reserved.</Typography>
        <Typography variant="body2" sx={{ mt: 1 }}>A modern solution for your printing needs.</Typography>
      </Box>
    </Box>
  );
};

export default LandingPage;
