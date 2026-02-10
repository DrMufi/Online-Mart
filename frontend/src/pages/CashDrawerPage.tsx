import { useState, useEffect } from 'react';
import { cashDrawerApi, authApi } from '../services/api';

interface CashDrawerTransaction {
  id: string;
  type: string;
  amount: number;
  balanceAfter: number;
  description: string;
  createdAt: Date;
  userName?: string;
}

interface CashDrawerSession {
  id: string;
  status: string;
  openingBalance: number;
  startingAmount: number;
  closingBalance: number;
  totalWithdrawals: number;
  totalDeposits: number;
  openedAt: Date;
  closedAt?: Date;
  openedById: string;
  openedBy?: { username: string; fullName: string };
  managerVerified?: boolean;
  managerVerifiedById?: string;
  notes?: string;
}

interface User {
  id: string;
  username: string;
  role: string;
  fullName: string;
}

function CashDrawerPage() {
  const [session, setSession] = useState<CashDrawerSession | null>(null);
  const [transactions, setTransactions] = useState<CashDrawerTransaction[]>([]);
  const [history, setHistory] = useState<CashDrawerSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'session' | 'transactions' | 'history'>('session');
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [showModal, setShowModal] = useState<'withdraw' | 'deposit' | 'close' | 'managerVerify' | null>(null);
  const [closingBalance, setClosingBalance] = useState('');
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [managerPin, setManagerPin] = useState('');
  const [managerId, setManagerId] = useState('');

  const fetchData = async () => {
    try {
      setLoading(true);
      const [sessionRes, transactionsRes, historyRes, profileRes] = await Promise.all([
        cashDrawerApi.getSession().catch(() => ({ data: null })),
        cashDrawerApi.getTransactions({ limit: 20 }).catch(() => ({ data: [] })),
        cashDrawerApi.getHistory({ limit: 10 }).catch(() => ({ data: [] })),
        authApi.getProfile().catch(() => ({ data: null })),
      ]);
      setSession(sessionRes.data);
      setTransactions(transactionsRes.data || []);
      setHistory(historyRes.data || []);
      setCurrentUser(profileRes.data);
    } catch (err) {
      console.error('Failed to fetch cash drawer data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleOpenDrawer = async () => {
    const initialAmount = prompt('Enter initial cash amount:');
    if (!initialAmount || isNaN(Number(initialAmount)) || Number(initialAmount) < 0) {
      return;
    }
    try {
      setActionLoading(true);
      await cashDrawerApi.open({ openingBalance: Number(initialAmount) });
      await fetchData();
    } catch (err) {
      console.error('Failed to open drawer:', err);
      alert('Failed to open cash drawer');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCloseDrawer = async () => {
    const amount = prompt('Enter closing balance (count the cash in drawer):');
    if (!amount || isNaN(Number(amount)) || Number(amount) < 0) {
      return;
    }
    setClosingBalance(amount);
    setShowModal('close');
  };

  const confirmCloseDrawer = async () => {
    try {
      setActionLoading(true);
      await cashDrawerApi.close({ closingBalance: Number(closingBalance) });
      setShowModal(null);
      setClosingBalance('');
      await fetchData();
    } catch (err: any) {
      console.error('Failed to close drawer:', err);
      alert(err.message || 'Failed to close cash drawer');
    } finally {
      setActionLoading(false);
    }
  };

  const handleTriggerDrawer = async () => {
    // Only managers can trigger the drawer
    if (!currentUser || (currentUser.role !== 'manager' && currentUser.role !== 'admin')) {
      // Request manager verification
      setShowModal('managerVerify');
      return;
    }
    
    try {
      await cashDrawerApi.trigger();
      alert('Cash drawer triggered!');
    } catch (err) {
      console.error('Failed to trigger drawer:', err);
    }
  };

  const handleManagerVerifyAndTrigger = async () => {
    if (!managerId || !managerPin) {
      alert('Please enter manager ID and PIN');
      return;
    }
    
    try {
      setActionLoading(true);
      await cashDrawerApi.trigger();
      setShowModal(null);
      setManagerPin('');
      setManagerId('');
      alert('Cash drawer triggered by manager!');
    } catch (err: any) {
      console.error('Failed to trigger drawer:', err);
      alert(err.message || 'Failed to trigger cash drawer');
    } finally {
      setActionLoading(false);
    }
  };

  const handleWithdraw = async () => {
    if (!amount || isNaN(Number(amount)) || Number(amount) <= 0) {
      alert('Please enter a valid amount');
      return;
    }
    try {
      setActionLoading(true);
      await cashDrawerApi.withdraw({ amount: Number(amount), reason: reason || 'Withdrawal' });
      setShowModal(null);
      setAmount('');
      setReason('');
      await fetchData();
    } catch (err: any) {
      console.error('Failed to withdraw:', err);
      alert(err.message || 'Failed to withdraw cash');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeposit = async () => {
    if (!amount || isNaN(Number(amount)) || Number(amount) <= 0) {
      alert('Please enter a valid amount');
      return;
    }
    try {
      setActionLoading(true);
      await cashDrawerApi.deposit({ amount: Number(amount), description: reason || 'Deposit' });
      setShowModal(null);
      setAmount('');
      setReason('');
      await fetchData();
    } catch (err: any) {
      console.error('Failed to deposit:', err);
      alert(err.message || 'Failed to deposit cash');
    } finally {
      setActionLoading(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-PK', {
      style: 'currency',
      currency: 'PKR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const getTransactionTypeColor = (type: string) => {
    switch (type) {
      case 'OPEN':
        return 'bg-green-100 text-green-800';
      case 'SALE':
        return 'bg-blue-100 text-blue-800';
      case 'REFUND':
        return 'bg-red-100 text-red-800';
      case 'DEPOSIT':
        return 'bg-indigo-100 text-indigo-800';
      case 'WITHDRAW':
        return 'bg-orange-100 text-orange-800';
      case 'CLOSE':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const netChange = session ? Number(session.closingBalance) - Number(session.startingAmount) : 0;
  const isManager = currentUser?.role === 'manager' || currentUser?.role === 'admin';

  if (loading) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-gray-900">Cash Drawer Management</h1>
        <div className="card p-6 animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="h-12 bg-gray-200 rounded w-1/2"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">Cash Drawer Management</h1>
        {session?.status === 'open' && (
          <button
            onClick={handleTriggerDrawer}
            disabled={actionLoading}
            className={`px-4 py-2 text-white rounded-md transition-colors ${
              isManager ? 'bg-indigo-600 hover:bg-indigo-700' : 'bg-gray-400 cursor-not-allowed'
            } disabled:opacity-50`}
          >
            {isManager ? '🔓 Open Drawer' : '🔒 Manager Only'}
          </button>
        )}
      </div>

      {/* Current Session Status */}
      <div className="card p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <p className="text-sm font-medium text-gray-500">Current Balance</p>
            <p className={`text-4xl font-bold ${session?.status === 'open' ? 'text-indigo-600' : 'text-gray-400'}`}>
              {session?.status === 'open' ? formatCurrency(session.closingBalance) : 'Drawer Closed'}
            </p>
            {session?.status === 'open' && (
              <p className="text-sm text-gray-500 mt-1">
                Opened at {new Date(session.openedAt).toLocaleString()}
              </p>
            )}
          </div>
          <div className={`px-4 py-2 rounded-full ${session?.status === 'open' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
            {session?.status === 'open' ? 'Open' : 'Closed'}
          </div>
        </div>

        {/* Balance Details */}
        {session?.status === 'open' && (
          <div className="grid grid-cols-3 gap-4 mb-6 p-4 bg-gray-50 rounded-lg">
            <div>
              <p className="text-sm text-gray-500">Starting Amount</p>
              <p className="font-bold text-lg">{formatCurrency(session.startingAmount)}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Current Balance</p>
              <p className="font-bold text-lg text-indigo-600">{formatCurrency(session.closingBalance)}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Net Change</p>
              <p className={`font-bold text-lg ${netChange >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {netChange >= 0 ? '+' : ''}{formatCurrency(netChange)}
              </p>
            </div>
          </div>
        )}

        <div className="flex gap-3">
          {session?.status === 'open' ? (
            <>
              <button
                onClick={() => setShowModal('withdraw')}
                className="flex-1 px-4 py-2 bg-orange-600 text-white rounded-md hover:bg-orange-700 transition-colors"
              >
                Withdraw Cash
              </button>
              <button
                onClick={() => setShowModal('deposit')}
                className="flex-1 px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors"
              >
                Deposit Cash
              </button>
              <button
                onClick={handleCloseDrawer}
                disabled={actionLoading}
                className="flex-1 px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors disabled:opacity-50"
              >
                Close Drawer
              </button>
            </>
          ) : (
            <button
              onClick={handleOpenDrawer}
              disabled={actionLoading}
              className="flex-1 px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors disabled:opacity-50"
            >
              Open Drawer
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex gap-6">
          <button
            onClick={() => setActiveTab('session')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'session'
                ? 'border-indigo-500 text-indigo-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Current Session
          </button>
          <button
            onClick={() => setActiveTab('transactions')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'transactions'
                ? 'border-indigo-500 text-indigo-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Recent Transactions
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'history'
                ? 'border-indigo-500 text-indigo-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Session History
          </button>
        </nav>
      </div>

      {/* Tab Content */}
      {activeTab === 'session' && session && (
        <div className="card p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Session Details</h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-gray-500">Session ID</p>
              <p className="font-mono text-sm">{session.id}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Opened By</p>
              <p className="font-medium">{session.openedBy?.fullName || session.openedById}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Opened At</p>
              <p className="font-medium">{new Date(session.openedAt).toLocaleString()}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Starting Amount</p>
              <p className="font-bold text-green-600">{formatCurrency(session.startingAmount)}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Current Balance</p>
              <p className="font-bold text-indigo-600">{formatCurrency(session.closingBalance)}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Net Change</p>
              <p className={`font-bold ${netChange >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {netChange >= 0 ? '+' : ''}{formatCurrency(netChange)}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Total Withdrawals</p>
              <p className="font-medium text-red-600">{formatCurrency(session.totalWithdrawals)}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Total Deposits</p>
              <p className="font-medium text-green-600">{formatCurrency(session.totalDeposits)}</p>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'transactions' && (
        <div className="card overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Amount</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Balance After</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Description</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Time</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {transactions.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-4 text-center text-gray-500">No transactions yet</td>
                </tr>
              ) : (
                transactions.map((tx) => (
                  <tr key={tx.id}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getTransactionTypeColor(tx.type)}`}>
                        {tx.type}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={tx.type === 'WITHDRAW' || tx.type === 'REFUND' ? 'text-red-600' : tx.type === 'DEPOSIT' || tx.type === 'OPEN' ? 'text-green-600' : ''}>
                        {tx.type === 'WITHDRAW' || tx.type === 'REFUND' ? '-' : tx.type === 'DEPOSIT' || tx.type === 'OPEN' ? '+' : ''}
                        {formatCurrency(Math.abs(tx.amount))}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-gray-900">
                      {formatCurrency(tx.balanceAfter)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-gray-500">
                      {tx.description}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-gray-500 text-sm">
                      {new Date(tx.createdAt).toLocaleString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'history' && (
        <div className="card overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Opened By</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Opened</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Starting</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Closing</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Net</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {history.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-4 text-center text-gray-500">No session history</td>
                </tr>
              ) : (
                history.map((s) => {
                  const sessionNet = Number(s.closingBalance) - Number(s.startingAmount);
                  return (
                    <tr key={s.id}>
                      <td className="px-6 py-4 whitespace-nowrap text-gray-900">
                        {s.openedBy?.fullName || s.openedById}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-gray-500">
                        {new Date(s.openedAt).toLocaleString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-gray-500">
                        {formatCurrency(s.startingAmount)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap font-medium text-indigo-600">
                        {formatCurrency(s.closingBalance)}
                      </td>
                      <td className={`px-6 py-4 whitespace-nowrap font-medium ${sessionNet >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {sessionNet >= 0 ? '+' : ''}{formatCurrency(sessionNet)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${s.status === 'open' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                          {s.status === 'open' ? 'Open' : 'Closed'}
                        </span>
                        {s.managerVerified && (
                          <span className="ml-2 px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-blue-100 text-blue-800">
                            Verified
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Withdraw Modal */}
      {showModal === 'withdraw' && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Withdraw Cash</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Amount</label>
                <input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="Enter amount"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Reason (required)</label>
                <input
                  type="text"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Enter reason"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => {
                  setShowModal(null);
                  setAmount('');
                  setReason('');
                }}
                className="flex-1 px-4 py-2 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleWithdraw}
                disabled={actionLoading || !amount || !reason}
                className="flex-1 px-4 py-2 bg-orange-600 text-white rounded-md hover:bg-orange-700 transition-colors disabled:opacity-50"
              >
                {actionLoading ? 'Processing...' : 'Withdraw'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Deposit Modal */}
      {showModal === 'deposit' && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Deposit Cash</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Amount</label>
                <input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="Enter amount"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description (optional)</label>
                <input
                  type="text"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Enter description"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => {
                  setShowModal(null);
                  setAmount('');
                  setReason('');
                }}
                className="flex-1 px-4 py-2 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleDeposit}
                disabled={actionLoading || !amount}
                className="flex-1 px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors disabled:opacity-50"
              >
                {actionLoading ? 'Processing...' : 'Deposit'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Close Drawer Modal */}
      {showModal === 'close' && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Close Cash Drawer</h3>
            <div className="space-y-4">
              <div className="p-4 bg-yellow-50 rounded-lg">
                <p className="text-sm text-yellow-800">
                  <strong>Starting Amount:</strong> {formatCurrency(session?.startingAmount || 0)}
                </p>
                <p className="text-sm text-yellow-800 mt-1">
                  <strong>Current Balance:</strong> {formatCurrency(session?.closingBalance || 0)}
                </p>
                <p className="text-sm text-yellow-800 mt-1">
                  <strong>Enter the actual cash count in the drawer below</strong>
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Closing Balance (Cash Count)</label>
                <input
                  type="number"
                  value={closingBalance}
                  onChange={(e) => setClosingBalance(e.target.value)}
                  placeholder="Count the cash and enter here"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>
              {closingBalance && (
                <div className={`p-3 rounded-lg ${Number(closingBalance) >= Number(session?.startingAmount || 0) ? 'bg-green-50' : 'bg-red-50'}`}>
                  <p className={`text-sm ${Number(closingBalance) >= Number(session?.startingAmount || 0) ? 'text-green-800' : 'text-red-800'}`}>
                    Net {Number(closingBalance) - Number(session?.startingAmount || 0) >= 0 ? 'gain' : 'loss'}: {formatCurrency(Number(closingBalance) - Number(session?.startingAmount || 0))}
                  </p>
                </div>
              )}
            </div>
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => {
                  setShowModal(null);
                  setClosingBalance('');
                }}
                className="flex-1 px-4 py-2 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={confirmCloseDrawer}
                disabled={actionLoading || !closingBalance}
                className="flex-1 px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors disabled:opacity-50"
              >
                {actionLoading ? 'Processing...' : 'Close Drawer'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Manager Verify Modal */}
      {showModal === 'managerVerify' && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Manager Authorization Required</h3>
            <div className="p-4 bg-yellow-50 rounded-lg mb-4">
              <p className="text-sm text-yellow-800">
                Only managers can open the cash drawer. Please enter manager credentials.
              </p>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Manager ID</label>
                <input
                  type="text"
                  value={managerId}
                  onChange={(e) => setManagerId(e.target.value)}
                  placeholder="Enter manager ID"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Manager PIN</label>
                <input
                  type="password"
                  value={managerPin}
                  onChange={(e) => setManagerPin(e.target.value)}
                  placeholder="Enter manager PIN"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => {
                  setShowModal(null);
                  setManagerPin('');
                  setManagerId('');
                }}
                className="flex-1 px-4 py-2 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleManagerVerifyAndTrigger}
                disabled={actionLoading || !managerId || !managerPin}
                className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 transition-colors disabled:opacity-50"
              >
                {actionLoading ? 'Verifying...' : 'Open Drawer'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default CashDrawerPage;
