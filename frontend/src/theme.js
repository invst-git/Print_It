import { createTheme } from '@mui/material/styles';

const theme = createTheme({
  palette: {
    primary: {
      main: '#212121',
    },
    secondary: {
      main: '#dc004e',
    },
    background: {
      default: '#f0f2f5',
      paper: '#ffffff',
    }
  },
  typography: {
    fontFamily: 'Inter, Arial, sans-serif',
    
    // This is the existing variant for the header logo. It remains unchanged.
    logo: {
      fontFamily: '"Playball", cursive',
      fontSize: '2rem',
      fontWeight: '700',
    },

    // --- This is the new variant for the main landing page logo ---
    heroLogoText: {
      fontFamily: '"Playball", cursive',
      fontSize: '6rem', // Corrected from 60rem
      fontWeight: '700',
      fontStyle: 'italic',
      color: '#212121',
      marginBottom: '1.5rem',
    },

    // --- This is the new variant for the welcome message ---
    heroMessage: {
      fontFamily: 'Inter, sans-serif', // Use a clean sans-serif font
      fontSize: '1.6rem',
      fontStyle: 'italic',
      maxWidth: '650px',
      color: '#616161',
      lineHeight: 1.7,
      marginBottom: '3.5rem', // Adds the spacing you requested
    },
  },
});

export default theme;
