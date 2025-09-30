import React, { useContext, useState } from 'react';
import { Routes, Route, Link as RouterLink, useNavigate } from 'react-router-dom';
import { AuthContext } from './context/AuthContext';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

// Import Material UI components and Theme
import { ThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import AppBar from '@mui/material/AppBar';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import Box from '@mui/material/Box';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import AccountCircle from '@mui/icons-material/AccountCircle';
import Divider from '@mui/material/Divider';
import theme from './theme';

// Import Page and Component Files
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import VendorSignupPage from './pages/VendorSignupPage';
import UserDashboardRoutes from './routes/UserDashboardRoutes';
import VendorDashboardPage from './pages/VendorDashboardPage';
import AdminPage from './pages/AdminPage';

// --- User Menu Component ---
const UserMenu = () => {
  const { user, dispatch, isAdmin, isVendor } = useContext(AuthContext);
  const navigate = useNavigate();
  const [anchorEl, setAnchorEl] = useState(null);
  const open = Boolean(anchorEl);

  const handleMenu = (event) => setAnchorEl(event.currentTarget);
  const handleClose = () => setAnchorEl(null);
  
  const handleNavigate = (path) => {
    navigate(path);
    handleClose();
  };
  
  const handleLogout = () => {
    dispatch({ type: 'LOGOUT' });
    handleClose();
    navigate('/');
  };

  const getRole = () => {
    if (isAdmin) return "Administrator";
    if (isVendor) return "Vendor";
    return "Customer";
  };
  
  const getDashboardPath = () => {
      if(isAdmin) return '/';
      if(isVendor) return '/';
      return '/';
  }

  return (
    <div>
      <Button
        aria-label="account of current user"
        aria-controls="menu-appbar"
        aria-haspopup="true"
        onClick={handleMenu}
        color="inherit"
        startIcon={<AccountCircle />}
      >
        {isAdmin ? 'Admin Panel' : (isVendor ? 'Vendor Panel' : 'Dashboard')}
      </Button>
      <Menu
        id="menu-appbar"
        anchorEl={anchorEl}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        keepMounted
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        open={open}
        onClose={handleClose}
      >
        <Box sx={{ px: 2, py: 1 }}>
          <Typography variant="subtitle1" noWrap>{user?.email}</Typography>
          <Typography variant="body2" color="text.secondary" noWrap>{getRole()}</Typography>
        </Box>
        <Divider sx={{ my: 0.5 }} />
        
        <MenuItem onClick={() => handleNavigate(getDashboardPath())}>Dashboard</MenuItem>
        
        {!isAdmin && !isVendor && (
          <MenuItem onClick={() => handleNavigate('/my-orders')}>My Orders</MenuItem>
        )}
        
        <MenuItem onClick={handleLogout} sx={{color: 'error.main'}}>Logout</MenuItem>
      </Menu>
    </div>
  );
};


function App() {
  const { isAuthenticated, isVendor, isAdmin } = useContext(AuthContext);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <ToastContainer position="top-right" autoClose={5000} hideProgressBar={false} newestOnTop={false} closeOnClick rtl={false} pauseOnFocusLoss draggable pauseOnHover />

      <AppBar position="static" color="default" elevation={1}>
        <Toolbar>
          <Typography variant="logo" component={RouterLink} to="/" sx={{ flexGrow: 1, textDecoration: 'none', color: 'inherit' }}>
            Print It
          </Typography>
          
          {!isAuthenticated ? (
            <Box>
              <Button component={RouterLink} to="/vendor-signup" color="inherit">Become a Vendor</Button>
              <Button component={RouterLink} to="/login" color="inherit">Login</Button>
              <Button component={RouterLink} to="/signup" variant="outlined" sx={{ ml: 1.5 }}>Sign Up</Button>
            </Box>
          ) : (
            <UserMenu />
          )}
        </Toolbar>
      </AppBar>
      
      <main>
        <Routes>
          {/* --- DEFINITIVE FIX FOR ROLE-BASED ROUTING --- */}
          {!isAuthenticated ? (
            // Routes for Logged-Out Users
            <>
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/signup" element={<SignupPage />} />
              <Route path="/vendor-signup" element={<VendorSignupPage />} />
              {/* Redirect any other path to the landing page */}
              <Route path="*" element={<LandingPage />} /> 
            </>
          ) : isVendor ? (
            // Routes specifically for Logged-In VENDORS
            <Route path="/*" element={<VendorDashboardPage />} />
          ) : isAdmin ? (
            // Routes specifically for Logged-In ADMINS
            <Route path="/*" element={<AdminPage />} />
          ) : (
            // Routes for standard Logged-In USERS
            <Route path="/*" element={<UserDashboardRoutes />} />
          )}
          {/* --- END OF DEFINITIVE FIX --- */}
        </Routes>
      </main>
    </ThemeProvider>
  );
}

export default App;
