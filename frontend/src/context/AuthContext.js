import React, { createContext, useReducer, useEffect } from 'react';
import api, { setAuthToken, setupErrorInterceptor } from '../api/api';

const initialState = {
  isAuthenticated: false,
  user: null,
  token: localStorage.getItem('token'),
  isVendor: false,
  isAdmin: false,
  loading: true,
};

export const AuthContext = createContext(initialState);

const authReducer = (state, action) => {
  switch (action.type) {
    case 'LOGIN_SUCCESS':
      localStorage.setItem('token', action.payload.token);
      // Immediately set the token in the API headers
      setAuthToken(action.payload.token); 
      return { ...state, isAuthenticated: true, token: action.payload.token };
    case 'SET_USER_DATA':
      return {
        ...state,
        user: action.payload.user,
        isAdmin: action.payload.user.is_admin,
        isVendor: action.payload.isVendor,
        isAuthenticated: true,
        loading: false,
      };
    case 'AUTH_ERROR':
    case 'LOGOUT':
      localStorage.removeItem('token');
      // Clear the token from the API headers
      setAuthToken(null); 
      return { ...initialState, token: null, isAuthenticated: false, loading: false };
    default:
      return state;
  }
};

export const AuthProvider = ({ children }) => {
  const [state, dispatch] = useReducer(authReducer, initialState);

  useEffect(() => {
    // Setup the global error interceptor that logs the user out on 401 errors
    setupErrorInterceptor(() => dispatch({ type: 'LOGOUT' }));

    const loadUser = async () => {
      const token = localStorage.getItem('token');
      if (token) {
        // On page load, immediately set the token for any subsequent API calls
        setAuthToken(token);
        try {
          const profileRes = await api.get('/users/profile');
          const vendorRes = await api.get('/users/is-vendor');
          dispatch({
            type: 'SET_USER_DATA',
            payload: { user: profileRes.data, isVendor: vendorRes.data.isVendor },
          });
        } catch (err) {
          dispatch({ type: 'AUTH_ERROR' });
        }
      } else {
        dispatch({ type: 'AUTH_ERROR' });
      }
    };

    loadUser();
  }, []);

  if (state.loading) {
    return null; // or a full-page loading spinner
  }

  return (
    <AuthContext.Provider value={{ ...state, dispatch }}>
      {children}
    </AuthContext.Provider>
  );
};
