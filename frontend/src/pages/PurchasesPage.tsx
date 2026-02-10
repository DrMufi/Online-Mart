import { useState, useEffect } from 'react';
import { purchasesApi, productsApi } from '../services/api';
import { useAuthStore } from '../stores';

interface Supplier {
  id: string;
  name: string;
  contactPerson: string;
  phone: string;
  email: string;
  address: string;
  isActive: boolean;
}

interface PurchaseItem {
  id: string;
  productId: string;
  quantity: number;
  unitCost: number;
  totalCost: number;
}

interface Purchase {
  id: string;
  invoiceNumber: string;
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  status: string;
  createdAt: string;
  supplier?: Supplier;
  items: PurchaseItem[];
  createdBy?: {
    fullName: string;
  };
}

export default function PurchasesPage() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'purchases' | 'suppliers'>('purchases');
  const [showSupplierModal, setShowSupplierModal] = useState(false);
  const [showPurchaseModal, setShowPurchaseModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedPurchase, setSelectedPurchase] = useState<Purchase | null>(null);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [supplierForm, setSupplierForm] = useState({
    name: '',
    contactPerson: '',
    phone: '',
    email: '',
    address: '',
  });
  const [purchaseForm, setPurchaseForm] = useState({
    supplierId: '',
    taxAmount: 0,
    notes: '',
    items: [] as { productId: string; quantity: number; unitCost: number }[],
  });
  const user = useAuthStore((state) => state.user);
  const isManager = user?.role === 'admin' || user?.role === 'manager';

  useEffect(() => {
    fetchSuppliers();
    fetchPurchases();
    fetchProducts();
  }, [startDate, endDate]);

  const fetchSuppliers = async () => {
    try {
      const response = await purchasesApi.getSuppliers();
      setSuppliers(response.data);
    } catch (error) {
      console.error('Error fetching suppliers:', error);
    }
  };

  const fetchPurchases = async () => {
    try {
      setLoading(true);
      const params: any = {};
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;
      const response = await purchasesApi.getAll(params);
      setPurchases(response.data);
    } catch (error) {
      console.error('Error fetching purchases:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchProducts = async () => {
    try {
      const response = await productsApi.getAll();
      setProducts(response.data);
    } catch (error) {
      console.error('Error fetching products:', error);
    }
  };

  const handleCreateSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await purchasesApi.createSupplier(supplierForm);
      setShowSupplierModal(false);
      setSupplierForm({
        name: '',
        contactPerson: '',
        phone: '',
        email: '',
        address: '',
      });
      fetchSuppliers();
    } catch (error: any) {
      alert(error.response?.data?.message || 'Error creating supplier');
    }
  };

  const handleCreatePurchase = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await purchasesApi.create(purchaseForm);
      setShowPurchaseModal(false);
      setPurchaseForm({
        supplierId: '',
        taxAmount: 0,
        notes: '',
        items: [],
      });
      fetchPurchases();
    } catch (error: any) {
      alert(error.response?.data?.message || 'Error creating purchase');
    }
  };

  const addPurchaseItem = () => {
    setPurchaseForm({
      ...purchaseForm,
      items: [...purchaseForm.items, { productId: '', quantity: 1, unitCost: 0 }],
    });
  };

  const updatePurchaseItem = (index: number, field: string, value: any) => {
    const newItems = [...purchaseForm.items];
    newItems[index] = { ...newItems[index], [field]: value };
    setPurchaseForm({ ...purchaseForm, items: newItems });
  };

  const removePurchaseItem = (index: number) => {
    setPurchaseForm({
      ...purchaseForm,
      items: purchaseForm.items.filter((_, i) => i !== index),
    });
  };

  const calculatePurchaseTotal = () => {
    const subtotal = purchaseForm.items.reduce(
      (sum, item) => sum + item.quantity * item.unitCost,
      0
    );
    return subtotal + purchaseForm.taxAmount;
  };

  const getStatusBadge = (status: string) => {
    const styles: Record<string, string> = {
      pending: 'bg-yellow-100 text-yellow-800',
      received: 'bg-green-100 text-green-800',
      cancelled: 'bg-red-100 text-red-800',
    };
    return styles[status] || 'bg-gray-100 text-gray-800';
  };

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Purchases & Suppliers</h1>
        {isManager && (
          <div className="flex gap-2">
            <button
              onClick={() => setShowSupplierModal(true)}
              className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700"
            >
              Add Supplier
            </button>
            <button
              onClick={() => setShowPurchaseModal(true)}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
            >
              New Purchase
            </button>
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6">
        <button
          onClick={() => setActiveTab('purchases')}
          className={`px-4 py-2 rounded-lg ${
            activeTab === 'purchases' ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700'
          }`}
        >
          Purchase Orders
        </button>
        <button
          onClick={() => setActiveTab('suppliers')}
          className={`px-4 py-2 rounded-lg ${
            activeTab === 'suppliers' ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700'
          }`}
        >
          Suppliers
        </button>
      </div>

      {activeTab === 'purchases' && (
        <>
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
          </div>

          {/* Purchases Table */}
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <table className="min-w-full">
              <thead className="bg-gray-100">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Invoice #</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Date</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Supplier</th>
                  <th className="px-4 py-3 text-right text-sm font-semibold">Amount</th>
                  <th className="px-4 py-3 text-center text-sm font-semibold">Status</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Created By</th>
                  <th className="px-4 py-3 text-center text-sm font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-gray-500">
                      Loading...
                    </td>
                  </tr>
                ) : purchases.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-gray-500">
                      No purchases found
                    </td>
                  </tr>
                ) : (
                  purchases.map((purchase) => (
                    <tr key={purchase.id} className="border-t hover:bg-gray-50">
                      <td className="px-4 py-3 text-sm font-medium">{purchase.invoiceNumber}</td>
                      <td className="px-4 py-3 text-sm">
                        {new Date(purchase.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3 text-sm">{purchase.supplier?.name || '-'}</td>
                      <td className="px-4 py-3 text-sm text-right font-bold">
                        PKR {Number(purchase.totalAmount).toFixed(2)}
                      </td>
                      <td className="px-4 py-3 text-sm text-center">
                        <span
                          className={`px-2 py-1 rounded-full text-xs capitalize ${getStatusBadge(
                            purchase.status
                          )}`}
                        >
                          {purchase.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm">{purchase.createdBy?.fullName || '-'}</td>
                      <td className="px-4 py-3 text-sm text-center">
                        <button
                          onClick={() => {
                            setSelectedPurchase(purchase);
                            setShowDetailModal(true);
                          }}
                          className="text-blue-600 hover:text-blue-800"
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {activeTab === 'suppliers' && (
        <>
          {/* Suppliers Table */}
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <table className="min-w-full">
              <thead className="bg-gray-100">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Name</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Contact Person</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Phone</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Email</th>
                  <th className="px-4 py-3 text-center text-sm font-semibold">Status</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-gray-500">
                      Loading...
                    </td>
                  </tr>
                ) : suppliers.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-gray-500">
                      No suppliers found
                    </td>
                  </tr>
                ) : (
                  suppliers.map((supplier) => (
                    <tr key={supplier.id} className="border-t hover:bg-gray-50">
                      <td className="px-4 py-3 text-sm font-medium">{supplier.name}</td>
                      <td className="px-4 py-3 text-sm">{supplier.contactPerson || '-'}</td>
                      <td className="px-4 py-3 text-sm">{supplier.phone}</td>
                      <td className="px-4 py-3 text-sm">{supplier.email || '-'}</td>
                      <td className="px-4 py-3 text-sm text-center">
                        <span
                          className={`px-2 py-1 rounded-full text-xs ${
                            supplier.isActive
                              ? 'bg-green-100 text-green-800'
                              : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {supplier.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* Supplier Modal */}
      {showSupplierModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h2 className="text-xl font-bold mb-4">Add New Supplier</h2>
            <form onSubmit={handleCreateSupplier}>
              <div>
                <label className="block text-sm font-medium mb-1">Supplier Name *</label>
                <input
                  type="text"
                  required
                  value={supplierForm.name}
                  onChange={(e) => setSupplierForm({ ...supplierForm, name: e.target.value })}
                  className="w-full border border-gray-300 rounded px-3 py-2"
                />
              </div>
              <div className="mt-4">
                <label className="block text-sm font-medium mb-1">Contact Person</label>
                <input
                  type="text"
                  value={supplierForm.contactPerson}
                  onChange={(e) =>
                    setSupplierForm({ ...supplierForm, contactPerson: e.target.value })
                  }
                  className="w-full border border-gray-300 rounded px-3 py-2"
                />
              </div>
              <div className="mt-4">
                <label className="block text-sm font-medium mb-1">Phone *</label>
                <input
                  type="text"
                  required
                  value={supplierForm.phone}
                  onChange={(e) => setSupplierForm({ ...supplierForm, phone: e.target.value })}
                  className="w-full border border-gray-300 rounded px-3 py-2"
                />
              </div>
              <div className="mt-4">
                <label className="block text-sm font-medium mb-1">Email</label>
                <input
                  type="email"
                  value={supplierForm.email}
                  onChange={(e) => setSupplierForm({ ...supplierForm, email: e.target.value })}
                  className="w-full border border-gray-300 rounded px-3 py-2"
                />
              </div>
              <div className="mt-4">
                <label className="block text-sm font-medium mb-1">Address</label>
                <textarea
                  value={supplierForm.address}
                  onChange={(e) => setSupplierForm({ ...supplierForm, address: e.target.value })}
                  className="w-full border border-gray-300 rounded px-3 py-2"
                  rows={2}
                />
              </div>
              <div className="flex justify-end gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => setShowSupplierModal(false)}
                  className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700">
                  Create Supplier
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Purchase Modal */}
      {showPurchaseModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-3xl max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-bold mb-4">Create Purchase Order</h2>
            <form onSubmit={handleCreatePurchase}>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Supplier *</label>
                  <select
                    required
                    value={purchaseForm.supplierId}
                    onChange={(e) =>
                      setPurchaseForm({ ...purchaseForm, supplierId: e.target.value })
                    }
                    className="w-full border border-gray-300 rounded px-3 py-2"
                  >
                    <option value="">Select Supplier</option>
                    {suppliers.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Tax Amount</label>
                  <input
                    type="number"
                    step="0.01"
                    value={purchaseForm.taxAmount}
                    onChange={(e) =>
                      setPurchaseForm({ ...purchaseForm, taxAmount: parseFloat(e.target.value) })
                    }
                    className="w-full border border-gray-300 rounded px-3 py-2"
                  />
                </div>
              </div>

              <div className="mt-4">
                <label className="block text-sm font-medium mb-1">Notes</label>
                <textarea
                  value={purchaseForm.notes}
                  onChange={(e) => setPurchaseForm({ ...purchaseForm, notes: e.target.value })}
                  className="w-full border border-gray-300 rounded px-3 py-2"
                  rows={2}
                />
              </div>

              <div className="mt-4">
                <div className="flex justify-between items-center mb-2">
                  <label className="block text-sm font-medium">Items</label>
                  <button
                    type="button"
                    onClick={addPurchaseItem}
                    className="text-blue-600 hover:text-blue-800 text-sm"
                  >
                    + Add Item
                  </button>
                </div>

                {purchaseForm.items.length === 0 ? (
                  <div className="text-center py-4 text-gray-500 border rounded">
                    No items added. Click "Add Item" to add products.
                  </div>
                ) : (
                  <div className="border rounded-lg overflow-hidden">
                    <table className="min-w-full">
                      <thead className="bg-gray-100">
                        <tr>
                          <th className="px-3 py-2 text-left text-sm">Product</th>
                          <th className="px-3 py-2 text-right text-sm">Qty</th>
                          <th className="px-3 py-2 text-right text-sm">Unit Cost</th>
                          <th className="px-3 py-2 text-right text-sm">Total</th>
                          <th className="px-3 py-2 text-center text-sm"></th>
                        </tr>
                      </thead>
                      <tbody>
                        {purchaseForm.items.map((item, index) => (
                          <tr key={index} className="border-t">
                            <td className="px-3 py-2">
                              <select
                                value={item.productId}
                                onChange={(e) =>
                                  updatePurchaseItem(index, 'productId', e.target.value)
                                }
                                className="w-full border border-gray-300 rounded px-2 py-1"
                                required
                              >
                                <option value="">Select</option>
                                {products.map((p) => (
                                  <option key={p.id} value={p.id}>
                                    {p.name} ({p.sku})
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="px-3 py-2">
                              <input
                                type="number"
                                min="1"
                                value={item.quantity}
                                onChange={(e) =>
                                  updatePurchaseItem(index, 'quantity', parseInt(e.target.value))
                                }
                                className="w-20 border border-gray-300 rounded px-2 py-1 text-right"
                                required
                              />
                            </td>
                            <td className="px-3 py-2">
                              <input
                                type="number"
                                step="0.01"
                                min="0"
                                value={item.unitCost}
                                onChange={(e) =>
                                  updatePurchaseItem(index, 'unitCost', parseFloat(e.target.value))
                                }
                                className="w-24 border border-gray-300 rounded px-2 py-1 text-right"
                                required
                              />
                            </td>
                            <td className="px-3 py-2 text-right font-medium">
                              PKR {(item.quantity * item.unitCost).toFixed(2)}
                            </td>
                            <td className="px-3 py-2 text-center">
                              <button
                                type="button"
                                onClick={() => removePurchaseItem(index)}
                                className="text-red-600 hover:text-red-800"
                              >
                                ×
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="mt-4 text-right">
                <div className="text-lg font-bold">
                  Total: PKR {calculatePurchaseTotal().toFixed(2)}
                </div>
              </div>

              <div className="flex justify-end gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => setShowPurchaseModal(false)}
                  className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!purchaseForm.supplierId || purchaseForm.items.length === 0}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                >
                  Create Purchase
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Purchase Detail Modal */}
      {showDetailModal && selectedPurchase && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-3xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h2 className="text-xl font-bold">Purchase Details</h2>
                <p className="text-gray-600">{selectedPurchase.invoiceNumber}</p>
              </div>
              <span
                className={`px-3 py-1 rounded-full text-sm capitalize ${getStatusBadge(
                  selectedPurchase.status
                )}`}
              >
                {selectedPurchase.status}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-4 text-sm">
              <div>
                <div className="text-gray-600">Date</div>
                <div>{new Date(selectedPurchase.createdAt).toLocaleString()}</div>
              </div>
              <div>
                <div className="text-gray-600">Supplier</div>
                <div>{selectedPurchase.supplier?.name || '-'}</div>
              </div>
              <div>
                <div className="text-gray-600">Contact</div>
                <div>{selectedPurchase.supplier?.phone || '-'}</div>
              </div>
              <div>
                <div className="text-gray-600">Created By</div>
                <div>{selectedPurchase.createdBy?.fullName || '-'}</div>
              </div>
            </div>

            {/* Items Table */}
            <div className="border rounded-lg overflow-hidden mb-4">
              <table className="min-w-full">
                <thead className="bg-gray-100">
                  <tr>
                    <th className="px-4 py-2 text-left text-sm">Product ID</th>
                    <th className="px-4 py-2 text-right text-sm">Quantity</th>
                    <th className="px-4 py-2 text-right text-sm">Unit Cost</th>
                    <th className="px-4 py-2 text-right text-sm">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedPurchase.items?.map((item) => (
                    <tr key={item.id} className="border-t">
                      <td className="px-4 py-2 text-sm">{item.productId}</td>
                      <td className="px-4 py-2 text-sm text-right">{item.quantity}</td>
                      <td className="px-4 py-2 text-sm text-right">
                        PKR {Number(item.unitCost).toFixed(2)}
                      </td>
                      <td className="px-4 py-2 text-sm text-right font-medium">
                        PKR {Number(item.totalCost).toFixed(2)}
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
                <span>PKR {Number(selectedPurchase.subtotal).toFixed(2)}</span>
              </div>
              <div className="flex justify-between mb-2">
                <span>Tax</span>
                <span>PKR {Number(selectedPurchase.taxAmount).toFixed(2)}</span>
              </div>
              <div className="flex justify-between font-bold text-xl">
                <span>Total</span>
                <span>PKR {Number(selectedPurchase.totalAmount).toFixed(2)}</span>
              </div>
            </div>

            <div className="flex justify-end mt-6">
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
    </div>
  );
}
