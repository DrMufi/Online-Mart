import { Routes, Route, Navigate } from 'react-router-dom';
import { useEffect } from 'react';
import { useAuthStore, useNetworkStore } from './stores';
import { syncService } from './services/sync';

// Pages
import LoginPage from './pages/LoginPage';
import POSPage from './pages/POSPage';
import DashboardPage from './pages/DashboardPage';
import InventoryPage from './pages/InventoryPage';
import ProductsPage from './pages/ProductsPage';
import SalesPage from './pages/SalesPage';
import PurchasesPage from './pages/PurchasesPage';
import ReportsPage from './pages/ReportsPage';
import UserManagementPage from './pages/UserManagementPage';
import CashDrawerPage from './pages/CashDrawerPage';
import SettingsPage from './pages/SettingsPage';
import Layout from './components/Layout';

// Protected Route component
function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  
  return <>{children}</>;
}

// Cashier Route - redirects cashiers to POS for certain pages
function CashierRoute({ children }: { children: React.ReactNode }) {
  const { user } = useAuthStore();
  
  if (user?.role === 'cashier') {
    return <Navigate to="/pos" replace />;
  }
  
  return <>{children}</>;
}

function App() {
  const { isAuthenticated } = useAuthStore();
  const { setOnline } = useNetworkStore();

  useEffect(() => {
    // Initialize sync service
    syncService.start();

    // Set initial network status
    setOnline(navigator.onLine);

    // Listen for network changes
    const handleOnline = () => setOnline(true);
    const handleOffline = () => setOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      syncService.stop();
    };
  }, [setOnline]);

  return (
    <Routes>
      {/* Public routes */}
      <Route path="/login" element={<LoginPage />} />

      {/* Protected routes */}
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        {/* Redirect root to dashboard or POS based on role */}
        <Route
          index
          element={
            <CashierRoute>
              <DashboardPage />
            </CashierRoute>
          }
        />

        {/* POS Page - accessible by all authenticated users */}
        <Route path="pos" element={<POSPage />} />

        {/* Inventory Page - accessible by all authenticated users (including cashiers) */}
        <Route path="inventory" element={<InventoryPage />} />

        {/* Admin/Manager only routes */}
        <Route
          path="products"
          element={
            <CashierRoute>
              <ProductsPage />
            </CashierRoute>
          }
        />
        {/* Sales Page - accessible by all authenticated users (including cashiers) */}
        <Route path="sales" element={<SalesPage />} />
        <Route
          path="purchases"
          element={
            <CashierRoute>
              <PurchasesPage />
            </CashierRoute>
          }
        />
        <Route
          path="reports"
          element={
            <CashierRoute>
              <ReportsPage />
            </CashierRoute>
          }
        />
        <Route
          path="users"
          element={
            <CashierRoute>
              <UserManagementPage />
            </CashierRoute>
          }
        />
        <Route
          path="cash-drawer"
          element={
            <CashierRoute>
              <CashDrawerPage />
            </CashierRoute>
          }
        />
        <Route
          path="settings"
          element={
            <CashierRoute>
              <SettingsPage />
            </CashierRoute>
          }
        />
      </Route>

      {/* Catch all - redirect to login or dashboard */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
