import React from 'react';
import { Routes, Route } from 'react-router-dom';

// Import User-specific components
import UserHomePage from '../pages/UserHomePage';
import MyOrders from '../components/MyOrders';
import CreateOrder from '../components/CreateOrder';
import OrderDetailPage from '../pages/OrderDetailPage';

// All routes for a logged-in regular user
const UserDashboardRoutes = () => {
  return (
    <Routes>
      <Route index element={<UserHomePage />} />
      <Route path="my-orders" element={<MyOrders />} />
      <Route path="create-order" element={<CreateOrder />} />
      <Route path="order/:id" element={<OrderDetailPage />} />
    </Routes>
  );
};

export default UserDashboardRoutes;
