import { Routes, Route, Navigate } from 'react-router-dom';
import { SocketProvider } from './context/SocketContext';
import { Toaster } from 'sonner';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';
import { Role } from './context/AuthContext';
import { Suspense, lazy } from 'react';
import { Loader2 } from 'lucide-react';

// Lazy load components for code splitting
const Login = lazy(() => import('./pages/Login'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const StaffDashboard = lazy(() => import('./pages/StaffDashboard'));
const PurchaseAnalytics = lazy(() => import('./pages/PurchaseAnalytics'));
const Inventory = lazy(() => import('./pages/Inventory'));
const Sales = lazy(() => import('./pages/Sales'));
const Purchase = lazy(() => import('./pages/Purchase'));
const Insights = lazy(() => import('./pages/Insights'));
const Analytics = lazy(() => import('./pages/Analytics'));
const NotFound = lazy(() => import('./pages/NotFound'));
const Subscription = lazy(() => import('./pages/Subscription'));

// Loading component
const PageLoader = () => (
  <div className="min-h-screen flex items-center justify-center bg-slate-900">
    <Loader2 className="w-8 h-8 text-emerald-500 animate-spin" />
  </div>
);

function App() {
  return (
    <SocketProvider>
      <Toaster position="top-right" richColors />
      <Suspense fallback={<PageLoader />}>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="/login" element={<Login />} />

          {/* Protected Routes */}
          <Route element={
            <ProtectedRoute allowedRoles={[Role.ADMIN, Role.STAFF]}>
              <Layout />
            </ProtectedRoute>
          }>
            <Route path="/dashboard" element={<StaffDashboard />} />
            <Route path="/staff/dashboard" element={<StaffDashboard />} />
            <Route path="/staff/analytics" element={<PurchaseAnalytics />} />
            <Route path="/subscription" element={<Subscription />} />

            <Route path="/admin/dashboard" element={
              <ProtectedRoute allowedRoles={[Role.ADMIN]}>
                <AdminDashboard />
              </ProtectedRoute>
            } />

            <Route path="/inventory" element={<Inventory />} />
            <Route path="/sales" element={<Sales />} />
            <Route path="/insights" element={<Insights />} />
            <Route path="/analytics" element={
              <ProtectedRoute allowedRoles={[Role.ADMIN]}>
                <Analytics />
              </ProtectedRoute>
            } />

            <Route path="/purchase" element={
              <ProtectedRoute allowedRoles={[Role.ADMIN]}>
                <Purchase />
              </ProtectedRoute>
            } />
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </SocketProvider>
  );
}

export default App;
