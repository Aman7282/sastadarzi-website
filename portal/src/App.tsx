import React, { useEffect, useState } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate, Link } from "react-router-dom";
import { TokenService } from "../services/tokenService";
import { AdminLayout } from "./components/AdminLayout";
import { UserLayout } from "./components/UserLayout";

// Admin Pages
import { Landing } from "../pages/Landing";
import { Login } from "../pages/Login";
import { Dashboard } from "../pages/Dashboard";
import { CustomerList } from "../pages/CustomerList";
import { CustomerForm } from "../pages/CustomerForm";
import { CustomerView } from "../pages/CustomerView";
import OrderList from "../pages/OrderList";
import OrderCreate from "../pages/OrderCreate";
import { StaffManagement } from "../pages/StaffManagement";
import { Inventory } from "../pages/Inventory";
import { Expenses } from "../pages/Expenses";
import { Finance } from "../pages/Finance";
import { UsersList } from "../pages/UsersList";
import { AdminManagement } from "../pages/AdminManagement";

// User Pages
import { UserLogin } from "../pages/user/UserLogin";
import { UserRegister } from "../pages/user/UserRegister";
import { ForgotPassword } from "../pages/user/ForgotPassword";
import { ResetPassword } from "../pages/user/ResetPassword";
import { UserDashboard } from "../pages/user/UserDashboard";
import { UserMeasurements } from "../pages/user/UserMeasurements";
import { MeasurementForm } from "../pages/user/MeasurementForm";
import { UserOrders } from "../pages/user/UserOrders";
import { OrderTypeSelection } from "../pages/user/OrderTypeSelection";
import { UserOrderDetail } from "../pages/user/UserOrderDetail";
import { UserDesigns } from "../pages/user/UserDesigns";
import { DesignUpload } from "../pages/user/DesignUpload";
import { UserDesignDetail } from "../pages/user/UserDesignDetail";
import { UserOrderCreate } from "../pages/user/UserOrderCreate";
import { UserProfile } from "../pages/user/UserProfile";

// Protected Route Components
const AdminProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const [isAuth, setIsAuth] = useState<boolean | null>(null);

  useEffect(() => {
    const user = TokenService.getUserFromToken();
    setIsAuth(!!user && (user.role === 'admin' || user.role === 'super_admin'));
  }, []);

  if (isAuth === null) return <div>Loading...</div>;
  return isAuth ? <AdminLayout>{children}</AdminLayout> : <Navigate to="/login" replace />;
};

const UserProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const [isAuth, setIsAuth] = useState<boolean | null>(null);

  useEffect(() => {
    const user = TokenService.getUserFromToken();
    setIsAuth(!!user && user.role === 'user');
  }, []);

  if (isAuth === null) return <div>Loading...</div>;
  return isAuth ? <UserLayout>{children}</UserLayout> : <Navigate to="/user/login" replace />;
};

export default function App() {
  return (
    <Router basename="/app">
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/admin/login" element={<Navigate to="/login" replace />} />
        
        <Route path="/user/login" element={<UserLogin />} />
        <Route path="/user/register" element={<UserRegister />} />
        <Route path="/user/forgot-password" element={<ForgotPassword />} />
        <Route path="/user/reset-password" element={<ResetPassword />} />

        {/* Admin Protected Routes */}
        <Route path="/dashboard" element={<AdminProtectedRoute><Dashboard /></AdminProtectedRoute>} />
        <Route path="/customers" element={<AdminProtectedRoute><CustomerList /></AdminProtectedRoute>} />
        <Route path="/customers/new" element={<AdminProtectedRoute><CustomerForm mode="admin" /></AdminProtectedRoute>} />
        <Route path="/customers/:id/edit" element={<AdminProtectedRoute><CustomerForm mode="admin" /></AdminProtectedRoute>} />
        <Route path="/customers/:id/view" element={<AdminProtectedRoute><CustomerView /></AdminProtectedRoute>} />
        
        <Route path="/orders" element={<AdminProtectedRoute><OrderList /></AdminProtectedRoute>} />
        <Route path="/orders/new" element={<AdminProtectedRoute><OrderCreate /></AdminProtectedRoute>} />
        <Route path="/orders/:id/edit" element={<AdminProtectedRoute><OrderCreate /></AdminProtectedRoute>} />
        
        <Route path="/staff" element={<AdminProtectedRoute><StaffManagement /></AdminProtectedRoute>} />
        <Route path="/inventory" element={<AdminProtectedRoute><Inventory /></AdminProtectedRoute>} />
        <Route path="/expenses" element={<AdminProtectedRoute><Expenses /></AdminProtectedRoute>} />
        <Route path="/finance" element={<AdminProtectedRoute><Finance /></AdminProtectedRoute>} />
        <Route path="/users-list" element={<AdminProtectedRoute><UsersList /></AdminProtectedRoute>} />
        <Route path="/admin/management" element={<AdminProtectedRoute><AdminManagement /></AdminProtectedRoute>} />

        {/* User Protected Routes */}
        <Route path="/user/dashboard" element={<UserProtectedRoute><UserDashboard /></UserProtectedRoute>} />
        <Route path="/user/measurements" element={<UserProtectedRoute><UserMeasurements /></UserProtectedRoute>} />
        <Route path="/user/measurements/new" element={<UserProtectedRoute><CustomerForm mode="public" /></UserProtectedRoute>} />
        <Route path="/user/measurements/:id/edit" element={<UserProtectedRoute><CustomerForm mode="public" /></UserProtectedRoute>} />
        
        <Route path="/user/orders" element={<UserProtectedRoute><UserOrders /></UserProtectedRoute>} />
        <Route path="/user/orders/new" element={<UserProtectedRoute><OrderTypeSelection /></UserProtectedRoute>} />
        <Route path="/user/orders/:id" element={<UserProtectedRoute><UserOrderDetail /></UserProtectedRoute>} />
        <Route path="/user/orders/custom" element={<UserProtectedRoute><UserOrderCreate /></UserProtectedRoute>} />
        
        <Route path="/user/designs" element={<UserProtectedRoute><UserDesigns /></UserProtectedRoute>} />
        <Route path="/user/designs/upload" element={<UserProtectedRoute><DesignUpload /></UserProtectedRoute>} />
        <Route path="/user/designs/:id" element={<UserProtectedRoute><UserDesignDetail /></UserProtectedRoute>} />
        
        <Route path="/user/profile" element={<UserProtectedRoute><UserProfile /></UserProtectedRoute>} />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}
