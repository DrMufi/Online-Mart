import { useState, useEffect } from 'react';
import { usersApi, userActivityApi } from '../services/api';
import { useAuthStore } from '../stores';

interface User {
  id: string;
  username: string;
  email: string;
  fullName: string;
  role: string;
  isActive: boolean;
  lastLoginAt: string;
  createdAt: string;
}

interface ActivityLog {
  id: string;
  activityType: string;
  description: string;
  createdAt: string;
  user?: {
    id: string;
    username: string;
    fullName: string;
  };
}

// Default seeded users credentials
const SEEDED_USERS = [
  { username: 'admin', password: 'admin123', role: 'Admin', fullName: 'Admin User' },
  { username: 'manager', password: 'manager123', role: 'Manager', fullName: 'Store Manager' },
  { username: 'cashier', password: 'cashier123', role: 'Cashier', fullName: 'Cashier User' },
];

export default function UserManagementPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [deactivatedUsers, setDeactivatedUsers] = useState<User[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState<'users' | 'deactivated' | 'logs'>('users');
  const [isLiveMode, setIsLiveMode] = useState(true);
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());
  const user = useAuthStore((state) => state.user);
  const isAdmin = user?.role === 'admin';
  const isManager = user?.role === 'admin' || user?.role === 'manager';

  const [createData, setCreateData] = useState({
    username: '',
    email: '',
    password: '',
    fullName: '',
    role: 'cashier',
  });

  useEffect(() => {
    fetchUsers();
    fetchActivityLogs();
    
    // Live monitoring: poll for new activity every 3 seconds
    const pollInterval = setInterval(() => {
      if (isLiveMode && activeTab === 'logs') {
        fetchActivityLogs();
        setLastUpdate(new Date());
      }
    }, 3000);

    return () => clearInterval(pollInterval);
  }, [isLiveMode, activeTab]);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const response = await usersApi.getAll();
      const allUsers = response.data || [];
      // Separate active and deactivated users
      setUsers(allUsers.filter((u: User) => u.isActive));
      setDeactivatedUsers(allUsers.filter((u: User) => !u.isActive));
    } catch (error) {
      console.error('Error fetching users:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchActivityLogs = async () => {
    try {
      const response = await userActivityApi.getRecent(50);
      setActivityLogs(response.data || []);
    } catch (error) {
      console.error('Error fetching activity logs:', error);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await usersApi.create(createData);
      setShowCreateModal(false);
      setCreateData({
        username: '',
        email: '',
        password: '',
        fullName: '',
        role: 'cashier',
      });
      fetchUsers();
      alert('User created successfully!');
    } catch (error: any) {
      console.group('=== CREATE USER ERROR ===');
      console.log('Full error:', error);
      console.log('Error name:', error.name);
      console.log('Error message:', error.message);
      console.log('Error code:', error.code);
      console.log('Has response?', !!error.response);
      console.log('Response status:', error.response?.status);
      console.log('Response data:', error.response?.data);
      console.groupEnd();
      
      // Also show alert
      let errorMessage = 'Unknown error';
      let errorStatus = '';
      
      if (error.response) {
        errorStatus = `HTTP ${error.response.status || 'Unknown'}`;
        const responseData = error.response.data;
        
        if (responseData) {
          if (typeof responseData === 'string') {
            errorMessage = responseData;
          } else if (typeof responseData === 'object') {
            errorMessage = responseData.message || 
                         responseData.error || 
                         responseData.statusMessage ||
                         JSON.stringify(responseData, null, 2);
          }
        }
      } else if (error.request) {
        errorMessage = 'No response from server - check if backend is running on http://localhost:3000';
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      // Show in alert
      alert(`ERROR CREATING USER:\n\n${errorMessage}\n\n${errorStatus}\n\nCheck browser console (F12) for full details.`);
    }
  };

  const handleDeactivateUser = async (userId: string) => {
    if (!confirm('Are you sure you want to deactivate this user?')) return;
    try {
      await usersApi.deactivate(userId);
      fetchUsers();
      alert('User deactivated successfully!');
    } catch (error: any) {
      alert(error.response?.data?.message || 'Error deactivating user');
    }
  };

  const handleReactivateUser = async (userId: string) => {
    if (!confirm('Are you sure you want to reactivate this user?')) return;
    try {
      await usersApi.update(userId, { isActive: true });
      fetchUsers();
      alert('User reactivated successfully!');
    } catch (error: any) {
      alert(error.response?.data?.message || 'Error reactivating user');
    }
  };

  const handleDeleteUser = async (userId: string) => {
    if (!confirm('Are you sure you want to PERMANENTLY DELETE this user? This action cannot be undone.')) return;
    try {
      await usersApi.delete(userId);
      fetchUsers();
      alert('User deleted successfully!');
    } catch (error: any) {
      alert(error.response?.data?.message || 'Error deleting user');
    }
  };

  const getActivityIcon = (type: string) => {
    const icons: Record<string, string> = {
      login: '🔐',
      logout: '🚪',
      create: '➕',
      update: '✏️',
      delete: '🗑️',
      sale: '💰',
      refund: '↩️',
      inventory_adjust: '📦',
      price_update: '💵',
    };
    return icons[type] || '📋';
  };

  const getActivityColor = (type: string) => {
    const colors: Record<string, string> = {
      login: 'bg-green-100 text-green-800',
      logout: 'bg-gray-100 text-gray-800',
      create: 'bg-blue-100 text-blue-800',
      update: 'bg-yellow-100 text-yellow-800',
      delete: 'bg-red-100 text-red-800',
      sale: 'bg-purple-100 text-purple-800',
      refund: 'bg-orange-100 text-orange-800',
      inventory_adjust: 'bg-indigo-100 text-indigo-800',
      price_update: 'bg-teal-100 text-teal-800',
    };
    return colors[type] || 'bg-gray-100 text-gray-800';
  };

  const UserTable = ({ userList, showActions }: { userList: User[]; showActions: boolean }) => (
    <div className="bg-white rounded-lg shadow overflow-hidden">
      <table className="min-w-full">
        <thead className="bg-gray-100">
          <tr>
            <th className="px-4 py-3 text-left text-sm font-semibold">Username</th>
            <th className="px-4 py-3 text-left text-sm font-semibold">Full Name</th>
            <th className="px-4 py-3 text-left text-sm font-semibold">Email</th>
            <th className="px-4 py-3 text-left text-sm font-semibold">Role</th>
            <th className="px-4 py-3 text-left text-sm font-semibold">Status</th>
            <th className="px-4 py-3 text-left text-sm font-semibold">Last Login</th>
            {showActions && isAdmin && (
              <th className="px-4 py-3 text-center text-sm font-semibold">Actions</th>
            )}
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <tr>
              <td colSpan={7} className="px-4 py-8 text-center text-gray-500">
                Loading...
              </td>
            </tr>
          ) : userList.length === 0 ? (
            <tr>
              <td colSpan={7} className="px-4 py-8 text-center text-gray-500">
                No users found
              </td>
            </tr>
          ) : (
            userList.map((u) => (
              <tr key={u.id} className="border-t hover:bg-gray-50">
                <td className="px-4 py-3 text-sm font-medium">{u.username}</td>
                <td className="px-4 py-3 text-sm">{u.fullName}</td>
                <td className="px-4 py-3 text-sm">{u.email}</td>
                <td className="px-4 py-3 text-sm">
                  <span className={`px-2 py-1 rounded-full text-xs ${
                    u.role === 'admin' ? 'bg-red-100 text-red-800' :
                    u.role === 'manager' ? 'bg-blue-100 text-blue-800' :
                    'bg-gray-100 text-gray-800'
                  }`}>
                    {u.role}
                  </span>
                </td>
                <td className="px-4 py-3 text-sm">
                  <span className={`px-2 py-1 rounded-full text-xs ${
                    u.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                  }`}>
                    {u.isActive ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td className="px-4 py-3 text-sm">
                  {u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString() : 'Never'}
                </td>
                {showActions && isAdmin && (
                  <td className="px-4 py-3 text-sm text-center">
                    {u.id !== user?.id && (
                      <div className="flex justify-center gap-2">
                        {u.isActive ? (
                          <button
                            onClick={() => handleDeactivateUser(u.id)}
                            className="text-yellow-600 hover:text-yellow-800 text-sm"
                            title="Deactivate"
                          >
                            ⏸️
                          </button>
                        ) : (
                          <button
                            onClick={() => handleReactivateUser(u.id)}
                            className="text-green-600 hover:text-green-800 text-sm"
                            title="Reactivate"
                          >
                            ▶️
                          </button>
                        )}
                        <button
                          onClick={() => handleDeleteUser(u.id)}
                          className="text-red-600 hover:text-red-800 text-sm"
                          title="Delete"
                        >
                          🗑️
                        </button>
                      </div>
                    )}
                  </td>
                )}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">User Management</h1>
        {isManager && (
          <button
            onClick={() => setShowCreateModal(true)}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
          >
            Add New User
          </button>
        )}
      </div>

      {/* Default Credentials Info */}
      {isAdmin && (
        <div className="bg-blue-50 border-l-4 border-blue-400 p-4 mb-6 rounded">
          <h3 className="font-semibold text-blue-800 mb-2">🔑 Default System Credentials</h3>
          <p className="text-sm text-blue-700 mb-2">These are the seeded system users with their passwords:</p>
          <div className="grid grid-cols-3 gap-4 text-sm">
            {SEEDED_USERS.map((u) => (
              <div key={u.username} className="bg-white p-2 rounded border border-blue-200">
                <p><span className="font-medium">User:</span> {u.username}</p>
                <p><span className="font-medium">Pass:</span> {u.password}</p>
                <p><span className="font-medium">Role:</span> {u.role}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-2 mb-6">
        <button
          onClick={() => setActiveTab('users')}
          className={`px-4 py-2 rounded-lg ${
            activeTab === 'users' ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700'
          }`}
        >
          Active Users ({users.length})
        </button>
        <button
          onClick={() => setActiveTab('deactivated')}
          className={`px-4 py-2 rounded-lg ${
            activeTab === 'deactivated' ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700'
          }`}
        >
          Deactivated ({deactivatedUsers.length})
        </button>
        <button
          onClick={() => setActiveTab('logs')}
          className={`px-4 py-2 rounded-lg ${
            activeTab === 'logs' ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700'
          }`}
        >
          Activity Logs
        </button>
      </div>

      {activeTab === 'users' && <UserTable userList={users} showActions={true} />}

      {activeTab === 'deactivated' && <UserTable userList={deactivatedUsers} showActions={true} />}

      {activeTab === 'logs' && (
        <>
          {/* Live Monitoring Controls */}
          <div className="bg-white rounded-lg shadow mb-4 p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <div className={`w-3 h-3 rounded-full ${isLiveMode ? 'bg-green-500 animate-pulse' : 'bg-gray-400'}`}></div>
                  <span className="font-medium text-gray-700">
                    {isLiveMode ? '🔴 Live Monitoring' : '⏸️ Paused'}
                  </span>
                </div>
                <span className="text-sm text-gray-500">
                  Last update: {lastUpdate.toLocaleTimeString()}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setIsLiveMode(!isLiveMode)}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                    isLiveMode 
                      ? 'bg-yellow-100 text-yellow-700 hover:bg-yellow-200' 
                      : 'bg-green-100 text-green-700 hover:bg-green-200'
                  }`}
                >
                  {isLiveMode ? '⏸️ Pause' : '▶️ Resume'}
                </button>
                <button
                  onClick={() => {
                    fetchActivityLogs();
                    setLastUpdate(new Date());
                  }}
                  className="px-3 py-1.5 bg-blue-100 text-blue-700 rounded-lg text-sm font-medium hover:bg-blue-200 transition-colors"
                >
                  🔄 Refresh
                </button>
              </div>
            </div>
          </div>

          {/* Live Activity Feed */}
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <div className="p-4 bg-gradient-to-r from-green-50 to-blue-50 border-l-4 border-green-400 mb-4">
              <div className="flex">
                <div className="ml-3">
                  <p className="text-sm text-gray-700">
                    <span className="font-semibold">📡 Live Activity Feed:</span> All user activities are monitored in real-time.
                    {isLiveMode && <span className="text-green-600 ml-2">Auto-refresh every 3s</span>}
                  </p>
                </div>
              </div>
            </div>
            <div className="max-h-96 overflow-y-auto">
              {activityLogs.length === 0 ? (
                <div className="p-8 text-center text-gray-500">
                  No activity logs found
                </div>
              ) : (
                <div className="divide-y">
                  {activityLogs.map((log) => (
                    <div key={log.id} className="p-4 hover:bg-gray-50">
                      <div className="flex items-start gap-3">
                        <span className="text-2xl">{getActivityIcon(log.activityType)}</span>
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className={`px-2 py-0.5 rounded-full text-xs ${getActivityColor(log.activityType)}`}>
                              {log.activityType.replace(/_/g, ' ').toUpperCase()}
                            </span>
                            <span className="text-sm text-gray-500">
                              {new Date(log.createdAt).toLocaleString()}
                            </span>
                          </div>
                          <p className="text-sm text-gray-700">
                            {log.user ? (
                              <span className="font-medium">{log.user.fullName || log.user.username}</span>
                            ) : (
                              <span className="text-gray-400">System</span>
                            )}
                            {' '}{log.description}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {/* Create User Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h2 className="text-xl font-bold mb-4">Create New User</h2>
            <form onSubmit={handleCreateUser}>
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">Username *</label>
                <input
                  type="text"
                  required
                  value={createData.username}
                  onChange={(e) => setCreateData({ ...createData, username: e.target.value })}
                  className="w-full border border-gray-300 rounded px-3 py-2"
                  placeholder="Enter username"
                />
              </div>
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={createData.fullName}
                  onChange={(e) => setCreateData({ ...createData, fullName: e.target.value })}
                  className="w-full border border-gray-300 rounded px-3 py-2"
                  placeholder="Enter full name"
                />
              </div>
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">Email *</label>
                <input
                  type="email"
                  required
                  value={createData.email}
                  onChange={(e) => setCreateData({ ...createData, email: e.target.value })}
                  className="w-full border border-gray-300 rounded px-3 py-2"
                  placeholder="Enter email"
                />
              </div>
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">Password *</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={createData.password}
                  onChange={(e) => setCreateData({ ...createData, password: e.target.value })}
                  className="w-full border border-gray-300 rounded px-3 py-2"
                  placeholder="Enter password (min 6 characters)"
                />
              </div>
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">Role *</label>
                <select
                  required
                  value={createData.role}
                  onChange={(e) => setCreateData({ ...createData, role: e.target.value })}
                  className="w-full border border-gray-300 rounded px-3 py-2"
                >
                  <option value="cashier">Cashier</option>
                  <option value="manager">Manager</option>
                  {isAdmin && <option value="admin">Admin</option>}
                </select>
              </div>
              <div className="flex justify-end gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  Create User
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
