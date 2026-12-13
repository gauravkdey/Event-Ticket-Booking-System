import { Route, Routes } from 'react-router-dom';
import { Layout, NotFoundPage } from './components/Layout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { AuthPage } from './pages/AuthPage';
import { BackstagePage } from './pages/BackstagePage';
import { HomePage } from './pages/HomePage';
import { MyBookingsPage } from './pages/MyBookingsPage';

/** Routes and app-wide providers. The router itself is supplied by main.tsx (or by tests). */
export function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <Routes>
          <Route path="/login" element={<AuthPage mode="login" />} />
          <Route path="/register" element={<AuthPage mode="register" />} />
          <Route element={<Layout />}>
            <Route index element={<HomePage />} />
            <Route path="bookings" element={<ProtectedRoute><MyBookingsPage /></ProtectedRoute>} />
            <Route path="backstage" element={<ProtectedRoute admin><BackstagePage /></ProtectedRoute>} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </ToastProvider>
    </AuthProvider>
  );
}
