import { useState, useEffect } from 'react';
import { reportsApi, syncApi, cashDrawerApi, hardwareApi } from '../services/api';
import { useNetworkStore, useOfflineQueueStore } from '../stores';

interface DashboardStats {
  todaySales: {
    count: number;
    amount: number;
  };
  monthSales: number;
  lowStockCount: number;
  pendingSyncCount: number;
  lastSyncTime: Date | null;
}

interface CashDrawerSession {
  id: string;
  isOpen: boolean;
  balance: number;
  openedAt: Date;
  userId: string;
  userName?: string;
}

interface HardwareDevice {
  id: string;
  name: string;
  type: 'cash_drawer' | 'scanner' | 'printer' | 'display';
  status: 'connected' | 'disconnected' | 'unknown';
  port?: string;
  info?: string;
}

interface HardwareStatus {
  devices: HardwareDevice[];
  timestamp: Date;
  totalConnected: number;
  totalDevices: number;
}

function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats>({
    todaySales: { count: 0, amount: 0 },
    monthSales: 0,
    lowStockCount: 0,
    pendingSyncCount: 0,
    lastSyncTime: null,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [drawerSession, setDrawerSession] = useState<CashDrawerSession | null>(null);
  const [drawerActionLoading, setDrawerActionLoading] = useState(false);
  const [hardwareStatus, setHardwareStatus] = useState<HardwareStatus | null>(null);
  const [hardwareLoading, setHardwareLoading] = useState(false);
  
  const { status: networkStatus } = useNetworkStore();
  const { pendingSales } = useOfflineQueueStore();

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Fetch dashboard, sync status, drawer session, and hardware status in parallel
      const [dashboardRes, syncStatusRes, drawerRes, hardwareRes] = await Promise.all([
        reportsApi.getDashboard().catch(() => ({ data: { todaySales: { count: 0, amount: 0 }, monthSales: 0, lowStockCount: 0 } })),
        syncApi.getStatus().catch(() => ({ data: { pending: 0, lastSyncAt: null } })),
        cashDrawerApi.getSession().catch(() => ({ data: null })),
        hardwareApi.getStatus().catch(() => ({ data: { devices: [], totalConnected: 0, totalDevices: 0, timestamp: new Date() } })),
      ]);

      setStats({
        todaySales: dashboardRes.data.todaySales || { count: 0, amount: 0 },
        monthSales: dashboardRes.data.monthSales || 0,
        lowStockCount: dashboardRes.data.lowStockCount || 0,
        pendingSyncCount: syncStatusRes.data?.pending || pendingSales.length,
        lastSyncTime: syncStatusRes.data?.lastSyncAt || networkStatus.lastSyncTime,
      });

      setDrawerSession(drawerRes.data);
      setHardwareStatus(hardwareRes.data);
    } catch (err) {
      console.error('Failed to fetch dashboard data:', err);
      setError('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenDrawer = async () => {
    try {
      setDrawerActionLoading(true);
      const amount = prompt('Enter initial cash amount:');
      if (!amount || isNaN(Number(amount)) || Number(amount) < 0) {
        return;
      }
      await cashDrawerApi.open({ openingBalance: Number(amount) });
      await fetchDashboardData();
    } catch (err) {
      console.error('Failed to open drawer:', err);
      alert('Failed to open cash drawer');
    } finally {
      setDrawerActionLoading(false);
    }
  };

  const handleCloseDrawer = async () => {
    try {
      setDrawerActionLoading(true);
      if (!confirm('Are you sure you want to close the cash drawer?')) {
        return;
      }
      await cashDrawerApi.close({ closingBalance: drawerSession?.balance || 0 });
      await fetchDashboardData();
    } catch (err) {
      console.error('Failed to close drawer:', err);
      alert('Failed to close cash drawer');
    } finally {
      setDrawerActionLoading(false);
    }
  };

  const handleTriggerDrawer = async () => {
    try {
      await cashDrawerApi.trigger();
    } catch (err) {
      console.error('Failed to trigger drawer:', err);
    }
  };

  const handleRefreshHardware = async () => {
    try {
      setHardwareLoading(true);
      const res = await hardwareApi.getStatus();
      setHardwareStatus(res.data);
    } catch (err) {
      console.error('Failed to refresh hardware status:', err);
    } finally {
      setHardwareLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
    
    // Refresh data every 30 seconds
    const interval = setInterval(fetchDashboardData, 30000);
    return () => clearInterval(interval);
  }, [pendingSales.length]);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-PK', {
      style: 'currency',
      currency: 'PKR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  if (loading && stats.todaySales.amount === 0) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="card p-6 animate-pulse">
              <div className="h-4 bg-gray-200 rounded w-1/2 mb-2"></div>
              <div className="h-8 bg-gray-200 rounded w-3/4"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <div className="flex items-center gap-4">
          {/* Sync Status Indicator */}
          <div className="flex items-center gap-2">
            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
              networkStatus.isOnline 
                ? 'bg-green-100 text-green-800' 
                : 'bg-red-100 text-red-800'
            }`}>
              <span className={`w-2 h-2 mr-1.5 rounded-full ${
                networkStatus.isOnline ? 'bg-green-400' : 'bg-red-400'
              }`}></span>
              {networkStatus.isOnline ? 'Online' : 'Offline'}
            </span>
            
            {networkStatus.isSyncing && (
              <span className="inline-flex items-center text-sm text-blue-600">
                <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-blue-600" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Syncing...
              </span>
            )}
          </div>
          
          <button
            onClick={fetchDashboardData}
            className="px-3 py-2 text-sm bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 transition-colors"
            disabled={loading}
          >
            {loading ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Today's Sales */}
        <div className="card p-6 border-l-4 border-blue-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Today's Sales</p>
              <p className="text-3xl font-bold text-gray-900 mt-1">
                {formatCurrency(stats.todaySales.amount)}
              </p>
              <p className="text-sm text-gray-500 mt-1">
                {stats.todaySales.count} transactions
              </p>
            </div>
            <div className="p-3 bg-blue-100 rounded-full">
              <svg className="w-8 h-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
          </div>
        </div>

        {/* This Month */}
        <div className="card p-6 border-l-4 border-green-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">This Month</p>
              <p className="text-3xl font-bold text-gray-900 mt-1">
                {formatCurrency(stats.monthSales)}
              </p>
              <p className="text-sm text-gray-500 mt-1">
                Total revenue
              </p>
            </div>
            <div className="p-3 bg-green-100 rounded-full">
              <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            </div>
          </div>
        </div>

        {/* Low Stock Items */}
        <div className="card p-6 border-l-4 border-yellow-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Low Stock Items</p>
              <p className="text-3xl font-bold text-yellow-600 mt-1">
                {stats.lowStockCount}
              </p>
              <p className="text-sm text-gray-500 mt-1">
                Need restocking
              </p>
            </div>
            <div className="p-3 bg-yellow-100 rounded-full">
              <svg className="w-8 h-8 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
          </div>
        </div>

        {/* Pending Sync */}
        <div className="card p-6 border-l-4 border-purple-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Pending Sync</p>
              <p className={`text-3xl font-bold mt-1 ${
                stats.pendingSyncCount > 0 ? 'text-purple-600' : 'text-gray-900'
              }`}>
                {stats.pendingSyncCount}
              </p>
              <p className="text-sm text-gray-500 mt-1">
                {stats.pendingSyncCount > 0 ? 'Awaiting sync' : 'All synced'}
              </p>
            </div>
            <div className={`p-3 rounded-full ${
              stats.pendingSyncCount > 0 ? 'bg-purple-100' : 'bg-gray-100'
            }`}>
              <svg className={`w-8 h-8 ${stats.pendingSyncCount > 0 ? 'text-purple-600' : 'text-gray-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            </div>
          </div>
        </div>
      </div>

      {/* Cash Drawer Widget */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="card p-6 border-l-4 border-indigo-500 lg:col-span-2">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Cash Drawer</p>
              <p className={`text-3xl font-bold mt-1 ${
                drawerSession?.isOpen ? 'text-indigo-600' : 'text-gray-400'
              }`}>
                {drawerSession?.isOpen ? formatCurrency(drawerSession.balance) : 'Closed'}
              </p>
              <p className="text-sm text-gray-500 mt-1">
                {drawerSession?.isOpen 
                  ? `Opened at ${new Date(drawerSession.openedAt).toLocaleTimeString()}`
                  : 'Drawer is closed'
                }
              </p>
            </div>
            <div className={`p-3 rounded-full ${
              drawerSession?.isOpen ? 'bg-indigo-100' : 'bg-gray-100'
            }`}>
              <svg className={`w-8 h-8 ${drawerSession?.isOpen ? 'text-indigo-600' : 'text-gray-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
              </svg>
            </div>
          </div>
        </div>

        <div className="card p-6">
          <p className="text-sm font-medium text-gray-500 mb-3">Drawer Actions</p>
          <div className="flex flex-col gap-2">
            {drawerSession?.isOpen ? (
              <>
                <button
                  onClick={handleTriggerDrawer}
                  className="w-full px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 transition-colors flex items-center justify-center gap-2"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  Open Drawer
                </button>
                <button
                  onClick={handleCloseDrawer}
                  disabled={drawerActionLoading}
                  className="w-full px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                  Close Drawer
                </button>
              </>
            ) : (
              <button
                onClick={handleOpenDrawer}
                disabled={drawerActionLoading}
                className="w-full px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                Open Drawer
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Hardware Status Widget */}
      <div className="card p-6">
        <div className="flex items-center justify-between mb-4">
          <p className="text-sm font-medium text-gray-500">Hardware Status</p>
          <button
            onClick={handleRefreshHardware}
            disabled={hardwareLoading}
            className="text-sm text-blue-600 hover:text-blue-700 disabled:opacity-50"
          >
            {hardwareLoading ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {hardwareStatus?.devices?.map((device) => (
            <div key={device.id} className={`p-3 rounded-lg border ${
              device.status === 'connected' 
                ? 'bg-green-50 border-green-200' 
                : device.status === 'disconnected'
                ? 'bg-red-50 border-red-200'
                : 'bg-gray-50 border-gray-200'
            }`}>
              <div className="flex items-center gap-2">
                <span className={`w-2 h-2 rounded-full ${
                  device.status === 'connected' ? 'bg-green-500' : 'bg-red-500'
                }`}></span>
                <span className="text-sm font-medium text-gray-700">{device.name}</span>
              </div>
              <p className="text-xs text-gray-500 mt-1">
                {device.status === 'connected' ? 'Ready' : 'Offline'}
              </p>
              {device.port && (
                <p className="text-xs text-gray-400 mt-1">{device.port}</p>
              )}
            </div>
          ))}
          {!hardwareStatus?.devices?.length && (
            <div className="col-span-5 text-sm text-gray-500 text-center py-4">
              No hardware detected. Connect devices to see status.
            </div>
          )}
        </div>
        {hardwareStatus && (
          <div className="mt-4 pt-4 border-t border-gray-200">
            <p className="text-sm text-gray-500">
              {hardwareStatus.totalConnected}/{hardwareStatus.totalDevices} devices connected
            </p>
          </div>
        )}
      </div>

      {/* Last Sync Time */}
      {stats.lastSyncTime && (
        <div className="text-sm text-gray-500 text-right">
          Last synced: {new Date(stats.lastSyncTime).toLocaleString()}
        </div>
      )}
    </div>
  );
}

export default DashboardPage;
