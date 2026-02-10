import { useState, useEffect } from 'react';
import { reportsApi } from '../services/api';
import { useAuthStore } from '../stores';

interface DashboardStats {
  todaySales: {
    count: number;
    amount: number;
  };
  monthSales: number;
}

interface DailyReport {
  date: string;
  summary: {
    totalSales: number;
    totalAmount: number;
    totalDiscount: number;
    totalTax: number;
    paymentBreakdown: Record<string, { count: number; amount: number }>;
  };
  sales: any[];
}

interface MonthlyReport {
  year: number;
  month: number;
  dailyData: {
    date: string;
    count: number;
    amount: number;
  }[];
}

interface TopSellingItem {
  productId: string;
  productName: string;
  totalQuantity: number;
  totalAmount: number;
}

interface ProfitReport {
  startDate: string;
  endDate: string;
  totalCost: number;
  totalRevenue: number;
  totalProfit: number;
  items: {
    productId: string;
    productName: string;
    quantity: number;
    costAmount: number;
    revenueAmount: number;
    profitAmount: number;
    profitMargin: number;
  }[];
}

export default function ReportsPage() {
  const [dashboard, setDashboard] = useState<DashboardStats | null>(null);
  const [dailyReport, setDailyReport] = useState<DailyReport | null>(null);
  const [monthlyReport, setMonthlyReport] = useState<MonthlyReport | null>(null);
  const [topSelling, setTopSelling] = useState<TopSellingItem[]>([]);
  const [profitReport, setProfitReport] = useState<ProfitReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'daily' | 'monthly' | 'topselling' | 'profit'>('dashboard');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [year, setYear] = useState(new Date().getFullYear());
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [startDate, setStartDate] = useState(
    new Date(new Date().setDate(new Date().getDate() - 30)).toISOString().split('T')[0]
  );
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);
  const [topLimit, setTopLimit] = useState(10);
  const user = useAuthStore((state) => state.user);
  const isManager = user?.role === 'admin' || user?.role === 'manager';

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      const response = await reportsApi.getDashboard();
      setDashboard(response.data);
    } catch (error) {
      console.error('Error fetching dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchDailyReport = async () => {
    try {
      setLoading(true);
      const response = await reportsApi.getDaily(date);
      setDailyReport(response.data);
    } catch (error) {
      console.error('Error fetching daily report:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchMonthlyReport = async () => {
    try {
      setLoading(true);
      const response = await reportsApi.getMonthly(year, month);
      setMonthlyReport(response.data);
    } catch (error) {
      console.error('Error fetching monthly report:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchTopSelling = async () => {
    try {
      setLoading(true);
      const response = await reportsApi.getTopSelling(startDate, endDate, topLimit);
      setTopSelling(response.data);
    } catch (error) {
      console.error('Error fetching top selling:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchProfitReport = async () => {
    try {
      setLoading(true);
      const response = await reportsApi.getProfit(startDate, endDate);
      setProfitReport(response.data);
    } catch (error) {
      console.error('Error fetching profit report:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleTabChange = (tab: typeof activeTab) => {
    setActiveTab(tab);
    setLoading(false);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-PK', {
      style: 'currency',
      currency: 'PKR',
    }).format(amount);
  };

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Reports & Analytics</h1>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6 flex-wrap">
        <button
          onClick={() => handleTabChange('dashboard')}
          className={`px-4 py-2 rounded-lg ${
            activeTab === 'dashboard' ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700'
          }`}
        >
          Dashboard
        </button>
        <button
          onClick={() => {
            handleTabChange('daily');
            fetchDailyReport();
          }}
          className={`px-4 py-2 rounded-lg ${
            activeTab === 'daily' ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700'
          }`}
        >
          Daily Report
        </button>
        <button
          onClick={() => {
            handleTabChange('monthly');
            fetchMonthlyReport();
          }}
          className={`px-4 py-2 rounded-lg ${
            activeTab === 'monthly' ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700'
          }`}
        >
          Monthly Report
        </button>
        <button
          onClick={() => {
            handleTabChange('topselling');
            fetchTopSelling();
          }}
          className={`px-4 py-2 rounded-lg ${
            activeTab === 'topselling' ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700'
          }`}
        >
          Top Selling
        </button>
        <button
          onClick={() => {
            handleTabChange('profit');
            fetchProfitReport();
          }}
          className={`px-4 py-2 rounded-lg ${
            activeTab === 'profit' ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700'
          }`}
        >
          Profit Report
        </button>
      </div>

      {/* Dashboard */}
      {activeTab === 'dashboard' && (
        <>
          {loading ? (
            <div className="text-center py-8 text-gray-500">Loading...</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="bg-white rounded-lg shadow p-6">
                <div className="text-sm text-gray-600 mb-1">Today's Sales</div>
                <div className="text-3xl font-bold text-blue-600">
                  {dashboard?.todaySales?.count || 0}
                </div>
                <div className="text-sm text-gray-500">transactions</div>
              </div>
              <div className="bg-white rounded-lg shadow p-6">
                <div className="text-sm text-gray-600 mb-1">Today's Revenue</div>
                <div className="text-3xl font-bold text-green-600">
                  {formatCurrency(dashboard?.todaySales?.amount || 0)}
                </div>
                <div className="text-sm text-gray-500">total sales</div>
              </div>
              <div className="bg-white rounded-lg shadow p-6">
                <div className="text-sm text-gray-600 mb-1">Monthly Revenue</div>
                <div className="text-3xl font-bold text-purple-600">
                  {formatCurrency(dashboard?.monthSales || 0)}
                </div>
                <div className="text-sm text-gray-500">this month</div>
              </div>
              <div className="bg-white rounded-lg shadow p-6">
                <div className="text-sm text-gray-600 mb-1">Avg. Transaction</div>
                <div className="text-3xl font-bold text-orange-600">
                  {formatCurrency(
                    dashboard?.todaySales?.count
                      ? (dashboard?.todaySales?.amount || 0) / dashboard?.todaySales?.count
                      : 0
                  )}
                </div>
                <div className="text-sm text-gray-500">per sale</div>
              </div>
            </div>
          )}
        </>
      )}

      {/* Daily Report */}
      {activeTab === 'daily' && (
        <>
          <div className="flex gap-4 mb-6">
            <div>
              <label className="block text-sm text-gray-600 mb-1">Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="border border-gray-300 rounded-lg px-3 py-2"
              />
            </div>
            <div className="flex items-end">
              <button
                onClick={fetchDailyReport}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
              >
                Generate Report
              </button>
            </div>
          </div>

          {loading ? (
            <div className="text-center py-8 text-gray-500">Loading...</div>
          ) : dailyReport ? (
            <>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                <div className="bg-white rounded-lg shadow p-4">
                  <div className="text-sm text-gray-600">Total Sales</div>
                  <div className="text-2xl font-bold">{dailyReport.summary.totalSales}</div>
                </div>
                <div className="bg-white rounded-lg shadow p-4">
                  <div className="text-sm text-gray-600">Total Revenue</div>
                  <div className="text-2xl font-bold text-green-600">
                    {formatCurrency(dailyReport.summary.totalAmount)}
                  </div>
                </div>
                <div className="bg-white rounded-lg shadow p-4">
                  <div className="text-sm text-gray-600">Total Discount</div>
                  <div className="text-2xl font-bold text-red-600">
                    {formatCurrency(dailyReport.summary.totalDiscount)}
                  </div>
                </div>
                <div className="bg-white rounded-lg shadow p-4">
                  <div className="text-sm text-gray-600">Total Tax</div>
                  <div className="text-2xl font-bold text-blue-600">
                    {formatCurrency(dailyReport.summary.totalTax)}
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow overflow-hidden">
                <div className="p-4 bg-gray-100 border-b">
                  <h3 className="font-semibold">Payment Breakdown</h3>
                </div>
                <div className="p-4 grid grid-cols-2 md:grid-cols-4 gap-4">
                  {Object.entries(dailyReport.summary.paymentBreakdown || {}).map(([method, data]) => (
                    <div key={method} className="border rounded p-3">
                      <div className="text-sm text-gray-600 capitalize">{method}</div>
                      <div className="text-lg font-bold">{data.count} sales</div>
                      <div className="text-green-600">{formatCurrency(data.amount)}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white rounded-lg shadow overflow-hidden mt-6">
                <div className="p-4 bg-gray-100 border-b">
                  <h3 className="font-semibold">Sales Details</h3>
                </div>
                <table className="min-w-full">
                  <thead className="bg-gray-100">
                    <tr>
                      <th className="px-4 py-3 text-left text-sm font-semibold">Invoice #</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold">Time</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold">Counter</th>
                      <th className="px-4 py-3 text-right text-sm font-semibold">Amount</th>
                      <th className="px-4 py-3 text-center text-sm font-semibold">Payment</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dailyReport.sales.map((sale, index) => (
                      <tr key={index} className="border-t">
                        <td className="px-4 py-3 text-sm">{sale.invoiceNumber}</td>
                        <td className="px-4 py-3 text-sm">
                          {new Date(sale.createdAt).toLocaleTimeString()}
                        </td>
                        <td className="px-4 py-3 text-sm">{sale.counter || '-'}</td>
                        <td className="px-4 py-3 text-sm text-right font-medium">
                          {formatCurrency(sale.totalAmount)}
                        </td>
                        <td className="px-4 py-3 text-sm text-center capitalize">
                          <span className="px-2 py-1 rounded-full text-xs bg-gray-100">
                            {sale.paymentMethod}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <div className="text-center py-8 text-gray-500">No data available</div>
          )}
        </>
      )}

      {/* Monthly Report */}
      {activeTab === 'monthly' && (
        <>
          <div className="flex gap-4 mb-6">
            <div>
              <label className="block text-sm text-gray-600 mb-1">Year</label>
              <input
                type="number"
                value={year}
                onChange={(e) => setYear(parseInt(e.target.value))}
                className="border border-gray-300 rounded-lg px-3 py-2 w-24"
              />
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Month</label>
              <select
                value={month}
                onChange={(e) => setMonth(parseInt(e.target.value))}
                className="border border-gray-300 rounded-lg px-3 py-2"
              >
                {Array.from({ length: 12 }, (_, i) => (
                  <option key={i + 1} value={i + 1}>
                    {new Date(2000, i).toLocaleString('default', { month: 'long' })}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-end">
              <button
                onClick={fetchMonthlyReport}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
              >
                Generate Report
              </button>
            </div>
          </div>

          {loading ? (
            <div className="text-center py-8 text-gray-500">Loading...</div>
          ) : monthlyReport ? (
            <div className="bg-white rounded-lg shadow overflow-hidden">
              <div className="p-4 bg-gray-100 border-b">
                <h3 className="font-semibold">
                  Sales Report - {monthlyReport.year} /{' '}
                  {new Date(monthlyReport.year, monthlyReport.month - 1).toLocaleString(
                    'default',
                    { month: 'long' }
                  )}
                </h3>
              </div>
              <table className="min-w-full">
                <thead className="bg-gray-100">
                  <tr>
                    <th className="px-4 py-3 text-left text-sm font-semibold">Date</th>
                    <th className="px-4 py-3 text-center text-sm font-semibold">Sales</th>
                    <th className="px-4 py-3 text-right text-sm font-semibold">Revenue</th>
                    <th className="px-4 py-3 text-right text-sm font-semibold">Avg. Sale</th>
                  </tr>
                </thead>
                <tbody>
                  {monthlyReport.dailyData.map((day, index) => (
                    <tr key={index} className="border-t hover:bg-gray-50">
                      <td className="px-4 py-3 text-sm">
                        {new Date(day.date).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3 text-sm text-center font-medium">{day.count}</td>
                      <td className="px-4 py-3 text-sm text-right text-green-600 font-medium">
                        {formatCurrency(day.amount)}
                      </td>
                      <td className="px-4 py-3 text-sm text-right">
                        {day.count > 0 ? formatCurrency(day.amount / day.count) : '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-gray-50">
                  <tr className="border-t font-bold">
                    <td className="px-4 py-3">Total</td>
                    <td className="px-4 py-3 text-center">
                      {monthlyReport.dailyData.reduce((sum, d) => sum + d.count, 0)}
                    </td>
                    <td className="px-4 py-3 text-right text-green-600">
                      {formatCurrency(
                        monthlyReport.dailyData.reduce((sum, d) => sum + d.amount, 0)
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">-</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">No data available</div>
          )}
        </>
      )}

      {/* Top Selling */}
      {activeTab === 'topselling' && (
        <>
          <div className="flex gap-4 mb-6 flex-wrap">
            <div>
              <label className="block text-sm text-gray-600 mb-1">Start Date</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="border border-gray-300 rounded-lg px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">End Date</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="border border-gray-300 rounded-lg px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Limit</label>
              <select
                value={topLimit}
                onChange={(e) => setTopLimit(parseInt(e.target.value))}
                className="border border-gray-300 rounded-lg px-3 py-2"
              >
                <option value={5}>5</option>
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
            </div>
            <div className="flex items-end">
              <button
                onClick={fetchTopSelling}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
              >
                Generate Report
              </button>
            </div>
          </div>

          {loading ? (
            <div className="text-center py-8 text-gray-500">Loading...</div>
          ) : topSelling.length > 0 ? (
            <div className="bg-white rounded-lg shadow overflow-hidden">
              <div className="p-4 bg-gray-100 border-b">
                <h3 className="font-semibold">
                  Top Selling Products ({startDate} to {endDate})
                </h3>
              </div>
              <table className="min-w-full">
                <thead className="bg-gray-100">
                  <tr>
                    <th className="px-4 py-3 text-left text-sm font-semibold">Rank</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold">Product</th>
                    <th className="px-4 py-3 text-right text-sm font-semibold">Qty Sold</th>
                    <th className="px-4 py-3 text-right text-sm font-semibold">Revenue</th>
                  </tr>
                </thead>
                <tbody>
                  {topSelling.map((item, index) => (
                    <tr key={item.productId} className="border-t hover:bg-gray-50">
                      <td className="px-4 py-3 text-sm">
                        <span
                          className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold ${
                            index === 0
                              ? 'bg-yellow-100 text-yellow-800'
                              : index === 1
                              ? 'bg-gray-100 text-gray-800'
                              : index === 2
                              ? 'bg-orange-100 text-orange-800'
                              : 'bg-gray-50 text-gray-600'
                          }`}
                        >
                          {index + 1}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm font-medium">{item.productName}</td>
                      <td className="px-4 py-3 text-sm text-right">{item.totalQuantity}</td>
                      <td className="px-4 py-3 text-sm text-right text-green-600 font-medium">
                        {formatCurrency(item.totalAmount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">No data available</div>
          )}
        </>
      )}

      {/* Profit Report */}
      {activeTab === 'profit' && (
        <>
          <div className="flex gap-4 mb-6 flex-wrap">
            <div>
              <label className="block text-sm text-gray-600 mb-1">Start Date</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="border border-gray-300 rounded-lg px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">End Date</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="border border-gray-300 rounded-lg px-3 py-2"
              />
            </div>
            <div className="flex items-end">
              <button
                onClick={fetchProfitReport}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
              >
                Generate Report
              </button>
            </div>
          </div>

          {loading ? (
            <div className="text-center py-8 text-gray-500">Loading...</div>
          ) : profitReport ? (
            <>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                <div className="bg-white rounded-lg shadow p-4">
                  <div className="text-sm text-gray-600">Total Cost</div>
                  <div className="text-2xl font-bold text-red-600">
                    {formatCurrency(profitReport.totalCost)}
                  </div>
                </div>
                <div className="bg-white rounded-lg shadow p-4">
                  <div className="text-sm text-gray-600">Total Revenue</div>
                  <div className="text-2xl font-bold text-green-600">
                    {formatCurrency(profitReport.totalRevenue)}
                  </div>
                </div>
                <div className="bg-white rounded-lg shadow p-4">
                  <div className="text-sm text-gray-600">Total Profit</div>
                  <div className="text-2xl font-bold text-blue-600">
                    {formatCurrency(profitReport.totalProfit)}
                  </div>
                </div>
                <div className="bg-white rounded-lg shadow p-4">
                  <div className="text-sm text-gray-600">Profit Margin</div>
                  <div className="text-2xl font-bold text-purple-600">
                    {profitReport.totalRevenue > 0
                      ? ((profitReport.totalProfit / profitReport.totalRevenue) * 100).toFixed(1)
                      : 0}
                    %
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow overflow-hidden">
                <div className="p-4 bg-gray-100 border-b">
                  <h3 className="font-semibold">Profit by Product</h3>
                </div>
                <table className="min-w-full">
                  <thead className="bg-gray-100">
                    <tr>
                      <th className="px-4 py-3 text-left text-sm font-semibold">Product</th>
                      <th className="px-4 py-3 text-right text-sm font-semibold">Qty</th>
                      <th className="px-4 py-3 text-right text-sm font-semibold">Cost</th>
                      <th className="px-4 py-3 text-right text-sm font-semibold">Revenue</th>
                      <th className="px-4 py-3 text-right text-sm font-semibold">Profit</th>
                      <th className="px-4 py-3 text-right text-sm font-semibold">Margin</th>
                    </tr>
                  </thead>
                  <tbody>
                    {profitReport.items.map((item, index) => (
                      <tr key={item.productId} className="border-t hover:bg-gray-50">
                        <td className="px-4 py-3 text-sm font-medium">{item.productName}</td>
                        <td className="px-4 py-3 text-sm text-right">{item.quantity}</td>
                        <td className="px-4 py-3 text-sm text-right text-red-600">
                          {formatCurrency(item.costAmount)}
                        </td>
                        <td className="px-4 py-3 text-sm text-right text-green-600">
                          {formatCurrency(item.revenueAmount)}
                        </td>
                        <td
                          className={`px-4 py-3 text-sm text-right font-medium ${
                            item.profitAmount >= 0 ? 'text-blue-600' : 'text-red-600'
                          }`}
                        >
                          {formatCurrency(item.profitAmount)}
                        </td>
                        <td className="px-4 py-3 text-sm text-right">
                          {item.profitMargin.toFixed(1)}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <div className="text-center py-8 text-gray-500">No data available</div>
          )}
        </>
      )}
    </div>
  );
}
