import { useState, useEffect } from 'react';
import { salesApi } from '../services/api';
import { useAuthStore } from '../stores';

interface SaleItem {
  id: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  discountAmount: number;
  taxAmount: number;
  netAmount: number;
}

interface Sale {
  id: string;
  invoiceNumber: string;
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  totalAmount: number;
  paymentMethod: string;
  status: string;
  createdAt: string;
  items: SaleItem[];
  createdBy?: {
    fullName: string;
    username: string;
  };
  counter?: {
    name: string;
  };
  customerName?: string;
  customerPhone?: string;
  notes?: string;
}

export default function SalesPage() {
  const [sales, setSales] = useState<Sale[]>([]);
  const [loading, setLoading] = useState(true);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selectedSale, setSelectedSale] = useState<Sale | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showRefundModal, setShowRefundModal] = useState(false);
  const [refundReason, setRefundReason] = useState('');
  const user = useAuthStore((state) => state.user);

  useEffect(() => {
    fetchSales();
  }, [startDate, endDate]);

  const fetchSales = async () => {
    try {
      setLoading(true);
      const params: any = {};
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;
      const response = await salesApi.getAll(params);
      setSales(response.data);
    } catch (error) {
      console.error('Error fetching sales:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRefund = async () => {
    if (!selectedSale || !refundReason) return;
    try {
      await salesApi.refund(selectedSale.id, { reason: refundReason });
      setShowRefundModal(false);
      setRefundReason('');
      setSelectedSale(null);
      fetchSales();
    } catch (error: any) {
      alert(error.response?.data?.message || 'Error processing refund');
    }
  };

  const openRefund = (sale: Sale) => {
    setSelectedSale(sale);
    setShowRefundModal(true);
  };

  const getStatusBadge = (status: string) => {
    const styles: Record<string, string> = {
      completed: 'bg-green-100 text-green-800',
      pending: 'bg-yellow-100 text-yellow-800',
      cancelled: 'bg-gray-100 text-gray-800',
      refunded: 'bg-red-100 text-red-800',
    };
    return styles[status] || 'bg-gray-100 text-gray-800';
  };

  const getPaymentBadge = (method: string) => {
    const labels: Record<string, string> = {
      cash: 'bg-blue-100 text-blue-800',
      card: 'bg-purple-100 text-purple-800',
      jazzcash: 'bg-pink-100 text-pink-800',
      easypaisa: 'bg-orange-100 text-orange-800',
      mixed: 'bg-gray-100 text-gray-800',
    };
    return labels[method] || 'bg-gray-100 text-gray-800';
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleString();
  };

  const printReceipt = (sale: Sale) => {
    const receiptContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Receipt - ${sale.invoiceNumber}</title>
        <style>
          @page { size: 58mm auto; margin: 0; }
          @media print {
            body { width: 58mm; margin: 0; padding: 2mm; font-family: monospace; font-size: 10px; }
            .no-print { display: none !important; }
          }
          body { width: 58mm; margin: 0; padding: 2mm; font-family: monospace; font-size: 10px; }
          .text-center { text-align: center; }
          .text-right { text-align: right; }
          .bold { font-weight: bold; }
          .border-bottom { border-bottom: 1px dashed #0005px 0; margin: ; }
          table { width: 100%; border-collapse: collapse; }
          .divider { border-bottom: 1px dashed #000; margin: 5px 0; }
        </style>
      </head>
      <body>
        <div class="text-center">
          <div class="bold" style="font-size: 14px;">SWISS MART</div>
          <div>Nehar Chock, Main Swabi Road Mardan</div>
          <div>Near Hascol Petrol Pump</div>
        </div>
        <div class="divider"></div>
        <div>Invoice: ${sale.invoiceNumber}</div>
        <div>Date: ${new Date(sale.createdAt).toLocaleDateString()}</div>
        <div>Time: ${new Date(sale.createdAt).toLocaleTimeString()}</div>
        <div>Cashier: ${sale.createdBy?.fullName || '-'}</div>
        <div class="divider"></div>
        <table>
          ${sale.items?.map(item => `
            <tr>
              <td colspan="2" style="vertical-align: top;">
                ${item.productName.substring(0, 15)}
              </td>
            </tr>
            <tr>
              <td>${item.quantity} x ${Number(item.unitPrice).toFixed(2)}</td>
              <td class="text-right">${Number(item.netAmount).toFixed(2)}</td>
            </tr>
          `).join('')}
        </table>
        <div class="divider"></div>
        <div class="text-right">
          <div>Subtotal: ${Number(sale.subtotal).toFixed(2)}</div>
          <div>Discount: -${Number(sale.discountAmount).toFixed(2)}</div>
          <div>Tax: ${Number(sale.taxAmount).toFixed(2)}</div>
        </div>
        <div class="divider"></div>
        <div class="text-center bold" style="font-size: 12px;">
          TOTAL: ${Number(sale.totalAmount).toFixed(2)}
        </div>
        <div class="divider"></div>
        <div class="text-center">
          <div>Payment: ${sale.paymentMethod.toUpperCase()}</div>
        </div>
        <div class="divider"></div>
        <div class="text-center">
          <div style="font-size: 9px;">Thank you for shopping!</div>
        </div>
        <div class="no-print" style="margin-top: 20px; text-align: center;">
          <button onclick="window.print()" style="padding: 10px 20px;">Print</button>
          <button onclick="window.close()" style="padding: 10px 20px; margin-left: 10px;">Close</button>
        </div>
      </body>
      </html>
    `;
    
    const printWindow = window.open('', '_blank', 'width=400,height=600');
    if (printWindow) {
      printWindow.document.write(receiptContent);
      printWindow.document.close();
    }
  };

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Sales History</h1>
      </div>

      {/* Filters */}
      <div className="flex gap-4 mb-6">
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
            onClick={fetchSales}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
          >
            Filter
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-lg shadow p-4">
          <div className="text-sm text-gray-600">Total Sales</div>
          <div className="text-2xl font-bold">{sales.length}</div>
        </div>
        <div className="bg-white rounded-lg shadow p-4">
          <div className="text-sm text-gray-600">Total Revenue</div>
          <div className="text-2xl font-bold text-green-600">
            PKR {sales.reduce((sum, s) => sum + Number(s.totalAmount), 0).toFixed(2)}
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-4">
          <div className="text-sm text-gray-600">Completed</div>
          <div className="text-2xl font-bold text-green-600">
            {sales.filter((s) => s.status === 'completed').length}
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-4">
          <div className="text-sm text-gray-600">Refunded</div>
          <div className="text-2xl font-bold text-red-600">
            {sales.filter((s) => s.status === 'refunded').length}
          </div>
        </div>
      </div>

      {/* Sales Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="min-w-full">
          <thead className="bg-gray-100">
            <tr>
              <th className="px-4 py-3 text-left text-sm font-semibold">Invoice #</th>
              <th className="px-4 py-3 text-left text-sm font-semibold">Date</th>
              <th className="px-4 py-3 text-left text-sm font-semibold">Customer</th>
              <th className="px-4 py-3 text-right text-sm font-semibold">Amount</th>
              <th className="px-4 py-3 text-center text-sm font-semibold">Payment</th>
              <th className="px-4 py-3 text-center text-sm font-semibold">Status</th>
              <th className="px-4 py-3 text-left text-sm font-semibold">Cashier</th>
              <th className="px-4 py-3 text-center text-sm font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-gray-500">
                  Loading...
                </td>
              </tr>
            ) : sales.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-gray-500">
                  No sales found
                </td>
              </tr>
            ) : (
              sales.map((sale) => (
                <tr key={sale.id} className="border-t hover:bg-gray-50">
                  <td className="px-4 py-3 text-sm font-medium">{sale.invoiceNumber}</td>
                  <td className="px-4 py-3 text-sm">{formatDate(sale.createdAt)}</td>
                  <td className="px-4 py-3 text-sm">
                    {sale.customerName || sale.customerPhone || '-'}
                  </td>
                  <td className="px-4 py-3 text-sm text-right font-bold">
                    PKR {Number(sale.totalAmount).toFixed(2)}
                  </td>
                  <td className="px-4 py-3 text-sm text-center">
                    <span
                      className={`px-2 py-1 rounded-full text-xs capitalize ${getPaymentBadge(
                        sale.paymentMethod
                      )}`}
                    >
                      {sale.paymentMethod}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm text-center">
                    <span
                      className={`px-2 py-1 rounded-full text-xs capitalize ${getStatusBadge(
                        sale.status
                      )}`}
                    >
                      {sale.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm">{sale.createdBy?.fullName || '-'}</td>
                  <td className="px-4 py-3 text-sm text-center">
                    <button
                      onClick={() => {
                        setSelectedSale(sale);
                        setShowDetailModal(true);
                      }}
                      className="text-blue-600 hover:text-blue-800 mr-3"
                    >
                      View
                    </button>
                    {sale.status === 'completed' && (
                      <button
                        onClick={() => openRefund(sale)}
                        className="text-red-600 hover:text-red-800"
                      >
                        Refund
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Sale Detail Modal */}
      {showDetailModal && selectedSale && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-3xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h2 className="text-xl font-bold">Sale Details</h2>
                <p className="text-gray-600">{selectedSale.invoiceNumber}</p>
              </div>
              <span
                className={`px-3 py-1 rounded-full text-sm capitalize ${getStatusBadge(
                  selectedSale.status
                )}`}
              >
                {selectedSale.status}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-4 text-sm">
              <div>
                <div className="text-gray-600">Date</div>
                <div>{formatDate(selectedSale.createdAt)}</div>
              </div>
              <div>
                <div className="text-gray-600">Cashier</div>
                <div>{selectedSale.createdBy?.fullName || '-'}</div>
              </div>
              <div>
                <div className="text-gray-600">Payment Method</div>
                <div className="capitalize">{selectedSale.paymentMethod}</div>
              </div>
              <div>
                <div className="text-gray-600">Counter</div>
                <div>{selectedSale.counter?.name || '-'}</div>
              </div>
              {(selectedSale.customerName || selectedSale.customerPhone) && (
                <>
                  <div>
                    <div className="text-gray-600">Customer Name</div>
                    <div>{selectedSale.customerName || '-'}</div>
                  </div>
                  <div>
                    <div className="text-gray-600">Customer Phone</div>
                    <div>{selectedSale.customerPhone || '-'}</div>
                  </div>
                </>
              )}
            </div>

            {/* Items Table */}
            <div className="border rounded-lg overflow-hidden mb-4">
              <table className="min-w-full">
                <thead className="bg-gray-100">
                  <tr>
                    <th className="px-4 py-2 text-left text-sm">Product</th>
                    <th className="px-4 py-2 text-right text-sm">Qty</th>
                    <th className="px-4 py-2 text-right text-sm">Price</th>
                    <th className="px-4 py-2 text-right text-sm">Discount</th>
                    <th className="px-4 py-2 text-right text-sm">Tax</th>
                    <th className="px-4 py-2 text-right text-sm">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedSale.items?.map((item) => (
                    <tr key={item.id} className="border-t">
                      <td className="px-4 py-2 text-sm">{item.productName}</td>
                      <td className="px-4 py-2 text-sm text-right">{item.quantity}</td>
                      <td className="px-4 py-2 text-sm text-right">
                        PKR {Number(item.unitPrice).toFixed(2)}
                      </td>
                      <td className="px-4 py-2 text-sm text-right text-red-600">
                        -PKR {Number(item.discountAmount).toFixed(2)}
                      </td>
                      <td className="px-4 py-2 text-sm text-right">
                        PKR {Number(item.taxAmount).toFixed(2)}
                      </td>
                      <td className="px-4 py-2 text-sm text-right font-medium">
                        PKR {Number(item.netAmount).toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Totals */}
            <div className="border-t pt-4">
              <div className="flex justify-between mb-2">
                <span>Subtotal</span>
                <span>PKR {Number(selectedSale.subtotal).toFixed(2)}</span>
              </div>
              <div className="flex justify-between mb-2 text-red-600">
                <span>Discount</span>
                <span>-PKR {Number(selectedSale.discountAmount).toFixed(2)}</span>
              </div>
              <div className="flex justify-between mb-2">
                <span>Tax</span>
                <span>PKR {Number(selectedSale.taxAmount).toFixed(2)}</span>
              </div>
              <div className="flex justify-between font-bold text-xl">
                <span>Total</span>
                <span>PKR {Number(selectedSale.totalAmount).toFixed(2)}</span>
              </div>
            </div>

            <div className="flex justify-end mt-6">
              <button
                onClick={() => printReceipt(selectedSale)}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 mr-3"
              >
                Print Receipt
              </button>
              <button
                onClick={() => setShowDetailModal(false)}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Refund Modal */}
      {showRefundModal && selectedSale && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h2 className="text-xl font-bold mb-4">Process Refund</h2>
            <div className="bg-gray-100 rounded-lg p-4 mb-4">
              <div className="text-sm text-gray-600">Invoice</div>
              <div className="font-bold">{selectedSale.invoiceNumber}</div>
              <div className="text-sm text-gray-600 mt-2">Amount to Refund</div>
              <div className="font-bold text-red-600">
                PKR {Number(selectedSale.totalAmount).toFixed(2)}
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Refund Reason *</label>
              <textarea
                required
                value={refundReason}
                onChange={(e) => setRefundReason(e.target.value)}
                className="w-full border border-gray-300 rounded px-3 py-2"
                rows={3}
                placeholder="Enter reason for refund..."
              />
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => {
                  setShowRefundModal(false);
                  setRefundReason('');
                  setSelectedSale(null);
                }}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleRefund}
                disabled={!refundReason}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50"
              >
                Process Refund
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
