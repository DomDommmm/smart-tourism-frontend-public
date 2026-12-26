import { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import LandingPage from './pages/landing/LandingPage';
import AuthPage from './pages/auth/AuthPage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';
import VerifyEmailPage from './pages/auth/VerifyEmailPage';
import ContactPage from './pages/landing/ContactPage';
import PricingPage from './pages/landing/PricingPage';
import DashboardLayout from './layouts/DashboardLayout';
import DashboardMain from './pages/dashboard/DashboardMain';
import SafetyPage from './pages/safety/SafetyPage';
import GroupPage from './pages/group/GroupPage';
import CommunityPage from './pages/community/CommunityPage';
import ProfilePage from './pages/profile/ProfilePage';
import AdminDashboard from './pages/admin/AdminDashboard';
import PlaceDetail from './pages/dashboard/PlaceDetail';
import Recommendations from './pages/dashboard/Recommendations';
import Settings from './pages/dashboard/Settings';
import Favorites from './pages/dashboard/Favorites';
import PaymentSuccess from './pages/payment/PaymentSuccess';
import PaymentFail from './pages/payment/PaymentFail';
import { MonitorProvider } from './contexts/MonitorContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { SocketProvider } from './contexts/SocketContext';
import AiChatWidget from './components/ui/AiChatWidget';
import { getStoredUser } from './utils/api';

const AppRoutes = () => {
  const location = useLocation();
  const [, setUserRevision] = useState(0);

  useEffect(() => {
    const syncCurrentUser = () => {
      setUserRevision((current) => current + 1);
    };

    window.addEventListener('smartplace:user-updated', syncCurrentUser);
    window.addEventListener('storage', syncCurrentUser);

    return () => {
      window.removeEventListener('smartplace:user-updated', syncCurrentUser);
      window.removeEventListener('storage', syncCurrentUser);
    };
  }, []);

  const currentUser = getStoredUser();
  const canUseAiChat = Boolean(currentUser?.id || currentUser?._id);

  return (
    <>
      <Routes location={location}>
        {/* Public Routes */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<AuthPage />} />
        <Route path="/register" element={<AuthPage />} />
        <Route path="/verify-email" element={<VerifyEmailPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/pricing" element={<PricingPage />} />
        <Route path="/payment/success" element={<PaymentSuccess />} />
        <Route path="/payment/fail" element={<PaymentFail />} />

        {/* Dashboard Routes (Protected in a real app) */}
        <Route path="/dashboard" element={
          <DashboardLayout>
            <DashboardMain />
          </DashboardLayout>
        } />

        <Route path="/place/:id" element={
          <DashboardLayout>
            <PlaceDetail />
          </DashboardLayout>
        } />
        
        <Route path="/recommendations" element={
          <DashboardLayout>
            <Recommendations />
          </DashboardLayout>
        } />

        <Route path="/settings" element={
          <DashboardLayout>
            <Settings />
          </DashboardLayout>
        } />

        <Route path="/favorites" element={
          <DashboardLayout>
            <Favorites />
          </DashboardLayout>
        } />

        <Route path="/safety" element={
          <DashboardLayout>
            <SafetyPage />
          </DashboardLayout>
        } />

        <Route path="/group" element={
          <DashboardLayout>
            <GroupPage />
          </DashboardLayout>
        } />

        <Route path="/community" element={
          <DashboardLayout>
            <CommunityPage />
          </DashboardLayout>
        } />

        <Route path="/profile/:userId" element={
          <DashboardLayout>
            <ProfilePage />
          </DashboardLayout>
        } />

        <Route path="/admin" element={
          <DashboardLayout>
            <AdminDashboard />
          </DashboardLayout>
        } />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      {canUseAiChat && <AiChatWidget />}
    </>
  );
};

function App() {
  return (
    <ThemeProvider>
      <MonitorProvider>
        <SocketProvider>
          <Router>
            <AppRoutes />
          </Router>
        </SocketProvider>
      </MonitorProvider>
    </ThemeProvider>
  );
}

export default App;
