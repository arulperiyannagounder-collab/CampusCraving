import React from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { AppProvider, useApp } from './context/AppContext';
import { Layout } from './components/Layout';
import { IntroAnimation } from './components/cinematic/IntroAnimation';
import { LoginSuccessAnimation } from './components/cinematic/LoginSuccessAnimation';
import { AuthCallbackPage } from './pages/AuthCallbackPage';
import { LoginPage } from './pages/LoginPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { RegisterPage } from './pages/RegisterPage';
import { HomePage } from './pages/HomePage';
import { FoodMenuPage } from './pages/FoodMenuPage';
import { FoodDetailPage } from './pages/FoodDetailPage';
import { GroupOrderPage } from './pages/GroupOrderPage';
import { JoinGroupOrderPage } from './pages/JoinGroupOrderPage';
import { CartPage } from './pages/CartPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { SubscriptionPage } from './pages/SubscriptionPage';
import { OrdersPage } from './pages/OrdersPage';
import { ProfilePage } from './pages/ProfilePage';
import { DeliveryPage } from './pages/DeliveryPage';
import { ParentWalletPage } from './pages/ParentWalletPage';
import { MessRescuePage } from './pages/MessRescuePage';
import { MessPassPage } from './pages/MessPassPage';
import { FreshersGuidePage } from './pages/FreshersGuidePage';

const REDIRECT_AFTER_LOGIN_KEY = 'swiggy_campus_redirect_after_login';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useApp();
  const location = useLocation();
  if (!isAuthenticated) {
    const target = `${location.pathname}${location.search}`;
    if (target && target !== '/login') {
      sessionStorage.setItem(REDIRECT_AFTER_LOGIN_KEY, target);
    }
    return <Navigate to="/login" replace />;
  }
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: 'easeOut' }}
    >
      <Layout>{children}</Layout>
    </motion.div>
  );
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, userRole } = useApp();
  if (isAuthenticated) {
    const savedRedirect = sessionStorage.getItem(REDIRECT_AFTER_LOGIN_KEY);
    if (savedRedirect && userRole !== 'delivery') {
      sessionStorage.removeItem(REDIRECT_AFTER_LOGIN_KEY);
      return <Navigate to={savedRedirect} replace />;
    }
    return <Navigate to={userRole === 'delivery' ? '/delivery' : '/'} replace />;
  }
  return <>{children}</>;
}

function AppRoutes() {
  const {
    experienceState,
    completeIntro,
    completeLoginAnimation,
    currentUser,
    isAuthenticated,
  } = useApp();

  return (
    <>
      <AnimatePresence mode="wait">
        {experienceState === 'INTRO_ANIMATION' && !isAuthenticated && (
          <IntroAnimation key="intro" onComplete={completeIntro} />
        )}

        {experienceState === 'LOGIN_SUCCESS_ANIMATION' && currentUser && (
          <LoginSuccessAnimation
            key="login-success"
            studentName={currentUser.name}
            hostelBlock={currentUser.hostelBlock}
            onComplete={completeLoginAnimation}
          />
        )}
      </AnimatePresence>

      {experienceState !== 'LOGIN_SUCCESS_ANIMATION' && (
        <Routes>
          <Route
            path="/login"
            element={
              <PublicRoute>
                <LoginPage />
              </PublicRoute>
            }
          />
          <Route
            path="/register"
            element={
              <PublicRoute>
                <RegisterPage />
              </PublicRoute>
            }
          />
          <Route
            path="/signup"
            element={
              <PublicRoute>
                <RegisterPage />
              </PublicRoute>
            }
          />
          <Route
            path="/forgot-password"
            element={
              <PublicRoute>
                <ForgotPasswordPage />
              </PublicRoute>
            }
          />
          <Route path="/auth/callback" element={<AuthCallbackPage />} />

          <Route
            path="/"
            element={
              <ProtectedRoute>
                <HomePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/menu"
            element={
              <ProtectedRoute>
                <FoodMenuPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/menu/:id"
            element={
              <ProtectedRoute>
                <FoodDetailPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/group-order"
            element={
              <ProtectedRoute>
                <GroupOrderPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/group-order/join/:groupId"
            element={
              <ProtectedRoute>
                <JoinGroupOrderPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/cart"
            element={
              <ProtectedRoute>
                <CartPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/checkout"
            element={
              <ProtectedRoute>
                <CheckoutPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/subscriptions"
            element={
              <ProtectedRoute>
                <SubscriptionPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/orders"
            element={
              <ProtectedRoute>
                <OrdersPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/delivery"
            element={
              <ProtectedRoute>
                <DeliveryPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/parent-wallet"
            element={
              <ProtectedRoute>
                <ParentWalletPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/mess-rescue"
            element={
              <ProtectedRoute>
                <MessRescuePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/mess-pass"
            element={
              <ProtectedRoute>
                <MessPassPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/freshers-guide"
            element={
              <ProtectedRoute>
                <FreshersGuidePage />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      )}
    </>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <AppRoutes />
      </AppProvider>
    </BrowserRouter>
  );
}

export default App;
