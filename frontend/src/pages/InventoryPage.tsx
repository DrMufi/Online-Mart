import { useState, useEffect } from 'react';
import { inventoryApi, productsApi } from '../services/api';
import { useAuthStore } from '../stores';

interface Inventory {
  id: string;
  productId: string;
  quantity: number;
  location: string;
  batchNumber: string;
  expiryDate: string;
  product: {
    id: string;
    name: string;
    sku: string;
    reorderLevel: number;
  };
}

interface LowStockProduct {
  id: string;
  name: string;
  sku: string;
  reorderLevel: number;
  totalStock: number;
}

interface InventoryValue {
  totalValue: number;
  totalItems: number;
  lowStockCount: number;
}

interface ProductPrice {
  costPrice: number;
  sellingPrice: number;
}

export default function InventoryPage() {
  const [inventory, setInventory] = useState<Inventory[]>([]);
  const [lowStock, setLowStock] = useState<LowStockProduct[]>([]);
  const [inventoryValue, setInventoryValue] = useState<InventoryValue>({ totalValue: 0, totalItems: 0, lowStockCount: 0 });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'stock' | 'adjustments'>('stock');
  const [showAdjustmentModal, setShowAdjustmentModal] = useState(false);
  const [showPriceModal, setShowPriceModal] = useState(false);
  const [priceProductId, setPriceProductId] = useState<string>('');
  const [priceData, setPriceData] = useState({
    costPrice: 0,
    sellingPrice: 0,
  });
  const [selectedProduct, setSelectedProduct] = useState<Inventory | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [products, setProducts] = useState<any[]>([]);
  const [adjustmentData, setAdjustmentData] = useState({
    productId: '',
    quantity: 0,
    batchNumber: '',
    location: '',
    expiryDate: '',
    reason: '',
  });
  const user = useAuthStore((state) => state.user);
  const isManager = user?.role === 'admin' || user?.role === 'manager';

  useEffect(() => {
    fetchInventory();
    fetchLowStock();
    fetchProducts();
    fetchInventoryValue();
  }, []);

  const fetchInventory = async () => {
    try {
      setLoading(true);
      const response = await inventoryApi.getAll();
      setInventory(response.data);
    } catch (error: any) {
      console.error('Error fetching inventory:', error);
      const errorMsg = error.response?.data?.message || error.message || 'Failed to load inventory';
      alert(`Error: ${errorMsg} (Status: ${error.response?.status || 'N/A'})`);
    } finally {
      setLoading(false);
    }
  };

  const fetchLowStock = async () => {
    try {
      const response = await inventoryApi.getLowStock();
      setLowStock(response.data);
    } catch (error: any) {
      console.error('Error fetching low stock:', error);
    }
  };

  const fetchProducts = async () => {
    try {
      const response = await productsApi.getAll();
      setProducts(response.data);
    } catch (error: any) {
      console.error('Error fetching products:', error);
      const errorMsg = error.response?.data?.message || error.message || 'Failed to load products';
      alert(`Error: ${errorMsg} (Status: ${error.response?.status || 'N/A'})`);
    }
  };

  const fetchInventoryValue = async () => {
    try {
      const response = await inventoryApi.getTotalValue();
      setInventoryValue(response.data);
    } catch (error: any) {
      console.error('Error fetching inventory value:', error);
    }
  };

  const handleAdjustment = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await inventoryApi.adjustStock(adjustmentData.productId, {
        quantity: adjustmentData.quantity,
        batchNumber: adjustmentData.batchNumber || null,
        location: adjustmentData.location || null,
        expiryDate: adjustmentData.expiryDate ? new Date(adjustmentData.expiryDate) : null,
      });
      setShowAdjustmentModal(false);
      setAdjustmentData({
        productId: '',
        quantity: 0,
        batchNumber: '',
        location: '',
        expiryDate: '',
        reason: '',
      });
      fetchInventory();
      fetchLowStock();
      fetchInventoryValue();
    } catch (error: any) {
      alert(error.response?.data?.message || 'Error adjusting stock');
    }
  };

  const openAdjustment = (productId: string) => {
    setAdjustmentData({ ...adjustmentData, productId });
    setShowAdjustmentModal(true);
  };

  const openPriceAdjustment = (item: Inventory) => {
    setPriceProductId(item.productId);
    // Get product prices from the item
    const product = products.find(p => p.id === item.productId);
    if (product) {
      setPriceData({
        costPrice: product.costPrice || 0,
        sellingPrice: product.sellingPrice || 0,
      });
    }
    setShowPriceModal(true);
  };

  const handlePriceAdjustment = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await inventoryApi.updatePrice(priceProductId, priceData);
      setShowPriceModal(false);
      setPriceData({ costPrice: 0, sellingPrice: 0 });
      setPriceProductId('');
      fetchInventory();
      fetchInventoryValue();
    } catch (error: any) {
      alert(error.response?.data?.message || 'Error updating price');
    }
  };

  const getStockStatus = (quantity: number, reorderLevel: number) => {
    if (quantity === 0) return { label: 'Out of Stock', color: 'bg-red-100 text-red-800' };
    if (quantity <= reorderLevel) return { label: 'Low Stock', color: 'bg-yellow-100 text-yellow-800' };
    return { label: 'In Stock', color: 'bg-green-100 text-green-800' };
  };

  const filteredInventory = inventory.filter((item) => {
    const searchLower = searchQuery.toLowerCase();
    const productName = item.product?.name?.toLowerCase() || '';
    const productSku = item.product?.sku?.toLowerCase() || '';
    const batchNumber = item.batchNumber?.toLowerCase() || '';
    const location = item.location?.toLowerCase() || '';
    
    return (
      productName.includes(searchLower) ||
      productSku.includes(searchLower) ||
      batchNumber.includes(searchLower) ||
      location.includes(searchLower)
    );
  });

  const filteredLowStock = lowStock.filter((item) => {
    const searchLower = searchQuery.toLowerCase();
    const productName = item.name?.toLowerCase() || '';
    const productSku = item.sku?.toLowerCase() || '';
    
    return (
      productName.includes(searchLower) ||
      productSku.includes(searchLower)
    );
  });

  return (
    <div className="p-6">
      {/* Search and Actions */}
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Inventory Management</h1>
        <div className="flex items-center gap-4">
          <div className="relative">
            <input
              type="text"
              placeholder="Search inventory..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 w-64"
            />
            <svg
              className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
          </div>
          {isManager && (
            <button
              onClick={() => setShowAdjustmentModal(true)}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
            >
              Stock Adjustment
            </button>
          )}
        </div>
      </div>

      {/* Inventory Value Card */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-gradient-to-r from-blue-500 to-blue-600 rounded-lg shadow p-6 text-white">
          <div className="text-sm opacity-80">Total Inventory Value</div>
          <div className="text-3xl font-bold mt-2">
            PKR {Number(inventoryValue.totalValue).toLocaleString('en-PK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="text-sm opacity-80 mt-2">
            {Number(inventoryValue.totalItems).toLocaleString()} items in stock
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <div className="text-sm text-gray-500">Low Stock Items</div>
          <div className="text-3xl font-bold mt-2 text-yellow-600">
            {lowStock.length}
          </div>
          <div className="text-sm text-gray-500 mt-2">
            Products below reorder level
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <div className="text-sm text-gray-500">Total Products</div>
          <div className="text-3xl font-bold mt-2 text-gray-800">
            {inventory.length}
          </div>
          <div className="text-sm text-gray-500 mt-2">
            Active inventory records
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6">
        <button
          onClick={() => setActiveTab('stock')}
          className={`px-4 py-2 rounded-lg ${
            activeTab === 'stock' ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700'
          }`}
        >
          Stock Levels
        </button>
        <button
          onClick={() => setActiveTab('adjustments')}
          className={`px-4 py-2 rounded-lg ${
            activeTab === 'adjustments' ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700'
          }`}
        >
          Low Stock Alerts
        </button>
      </div>

      {activeTab === 'stock' && (
        <>
          {/* Inventory Table */}
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <table className="min-w-full">
              <thead className="bg-gray-100">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Product</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">SKU</th>
                  <th className="px-4 py-3 text-center text-sm font-semibold">Quantity</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Location</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Batch #</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Expiry Date</th>
                  <th className="px-4 py-3 text-center text-sm font-semibold">Status</th>
                  {isManager && (
                    <th className="px-4 py-3 text-center text-sm font-semibold">Actions</th>
                  )}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center text-gray-500">
                      Loading...
                    </td>
                  </tr>
                ) : filteredInventory.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center text-gray-500">
                      {searchQuery ? 'No matching inventory records found' : 'No inventory records found'}
                    </td>
                  </tr>
                ) : (
                  filteredInventory.map((item) => {
                    const status = getStockStatus(item.quantity, item.product?.reorderLevel || 10);
                    return (
                      <tr key={item.id} className="border-t hover:bg-gray-50">
                        <td className="px-4 py-3 text-sm font-medium">
                          {item.product?.name || 'Unknown'}
                        </td>
                        <td className="px-4 py-3 text-sm">{item.product?.sku || '-'}</td>
                        <td className="px-4 py-3 text-sm text-center font-bold">{item.quantity}</td>
                        <td className="px-4 py-3 text-sm">{item.location || '-'}</td>
                        <td className="px-4 py-3 text-sm">{item.batchNumber || '-'}</td>
                        <td className="px-4 py-3 text-sm">
                          {item.expiryDate
                            ? new Date(item.expiryDate).toLocaleDateString()
                            : '-'}
                        </td>
                        <td className="px-4 py-3 text-sm text-center">
                          <span className={`px-2 py-1 rounded-full text-xs ${status.color}`}>
                            {status.label}
                          </span>
                        </td>
                        {isManager && (
                          <td className="px-4 py-3 text-sm text-center flex gap-2 justify-center">
                            <button
                              onClick={() => openAdjustment(item.productId)}
                              className="text-blue-600 hover:text-blue-800"
                            >
                              Stock
                            </button>
                            <button
                              onClick={() => openPriceAdjustment(item)}
                              className="text-green-600 hover:text-green-800"
                            >
                              Price
                            </button>
                          </td>
                        )}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {activeTab === 'adjustments' && (
        <>
          {/* Low Stock Alerts */}
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <div className="p-4 bg-yellow-50 border-l-4 border-yellow-400">
              <div className="flex">
                <div className="ml-3">
                  <p className="text-sm text-yellow-700">
                    Products below reorder level need to be restocked soon.
                  </p>
                </div>
              </div>
            </div>
            <table className="min-w-full">
              <thead className="bg-gray-100">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Product</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">SKU</th>
                  <th className="px-4 py-3 text-center text-sm font-semibold">Current Stock</th>
                  <th className="px-4 py-3 text-center text-sm font-semibold">Reorder Level</th>
                  <th className="px-4 py-3 text-center text-sm font-semibold">Needed</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-gray-500">
                      Loading...
                    </td>
                  </tr>
                ) : filteredLowStock.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-gray-500">
                      {searchQuery ? 'No matching low stock items' : 'All products are well stocked!'}
                    </td>
                  </tr>
                ) : (
                  filteredLowStock.map((item) => {
                    const needed = (item.reorderLevel * 2) - item.totalStock;
                    return (
                      <tr key={item.id} className="border-t hover:bg-gray-50">
                        <td className="px-4 py-3 text-sm font-medium">{item.name}</td>
                        <td className="px-4 py-3 text-sm">{item.sku}</td>
                        <td className="px-4 py-3 text-sm text-center font-bold text-red-600">
                          {item.totalStock}
                        </td>
                        <td className="px-4 py-3 text-sm text-center">{item.reorderLevel}</td>
                        <td className="px-4 py-3 text-sm text-center text-green-600 font-bold">
                          {needed > 0 ? needed : 0}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* Stock Adjustment Modal */}
      {showAdjustmentModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h2 className="text-xl font-bold mb-4">Stock Adjustment</h2>
            <form onSubmit={handleAdjustment}>
              <div>
                <label className="block text-sm font-medium mb-1">Product *</label>
                <select
                  required
                  value={adjustmentData.productId}
                  onChange={(e) =>
                    setAdjustmentData({ ...adjustmentData, productId: e.target.value })
                  }
                  className="w-full border border-gray-300 rounded px-3 py-2"
                >
                  <option value="">Select Product</option>
                  {products.map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.name} ({product.sku})
                    </option>
                  ))}
                </select>
              </div>
              <div className="mt-4">
                <label className="block text-sm font-medium mb-1">
                  Quantity Adjustment *
                  <span className="text-gray-500 text-xs ml-2">
                    (Positive to add, Negative to remove)
                  </span>
                </label>
                <input
                  type="number"
                  required
                  value={adjustmentData.quantity}
                  onChange={(e) =>
                    setAdjustmentData({ ...adjustmentData, quantity: parseInt(e.target.value) })
                  }
                  className="w-full border border-gray-300 rounded px-3 py-2"
                  placeholder="e.g., 10 or -5"
                />
              </div>
              <div className="grid grid-cols-2 gap-4 mt-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Batch Number</label>
                  <input
                    type="text"
                    value={adjustmentData.batchNumber}
                    onChange={(e) =>
                      setAdjustmentData({ ...adjustmentData, batchNumber: e.target.value })
                    }
                    className="w-full border border-gray-300 rounded px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Location</label>
                  <input
                    type="text"
                    value={adjustmentData.location}
                    onChange={(e) =>
                      setAdjustmentData({ ...adjustmentData, location: e.target.value })
                    }
                    className="w-full border border-gray-300 rounded px-3 py-2"
                  />
                </div>
              </div>
              <div className="mt-4">
                <label className="block text-sm font-medium mb-1">Expiry Date</label>
                <input
                  type="date"
                  value={adjustmentData.expiryDate}
                  onChange={(e) =>
                    setAdjustmentData({ ...adjustmentData, expiryDate: e.target.value })
                  }
                  className="w-full border border-gray-300 rounded px-3 py-2"
                />
              </div>
              <div className="mt-4">
                <label className="block text-sm font-medium mb-1">Reason</label>
                <textarea
                  value={adjustmentData.reason}
                  onChange={(e) => setAdjustmentData({ ...adjustmentData, reason: e.target.value })}
                  className="w-full border border-gray-300 rounded px-3 py-2"
                  rows={2}
                  placeholder="Reason for adjustment..."
                />
              </div>
              <div className="flex justify-end gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => setShowAdjustmentModal(false)}
                  className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  Apply Adjustment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Price Adjustment Modal */}
      {showPriceModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h2 className="text-xl font-bold mb-4">Price Adjustment</h2>
            <form onSubmit={handlePriceAdjustment}>
              <div>
                <label className="block text-sm font-medium mb-1">Cost Price (PKR) *</label>
                <input
                  type="number"
                  required
                  min="0"
                  step="0.01"
                  value={priceData.costPrice}
                  onChange={(e) =>
                    setPriceData({ ...priceData, costPrice: parseFloat(e.target.value) })
                  }
                  className="w-full border border-gray-300 rounded px-3 py-2"
                  placeholder="0.00"
                />
              </div>
              <div className="mt-4">
                <label className="block text-sm font-medium mb-1">Selling Price (PKR) *</label>
                <input
                  type="number"
                  required
                  min="0"
                  step="0.01"
                  value={priceData.sellingPrice}
                  onChange={(e) =>
                    setPriceData({ ...priceData, sellingPrice: parseFloat(e.target.value) })
                  }
                  className="w-full border border-gray-300 rounded px-3 py-2"
                  placeholder="0.00"
                />
              </div>
              <div className="mt-4 p-3 bg-gray-100 rounded">
                <div className="text-sm text-gray-600">
                  Profit Margin: <span className="font-bold">
                    {priceData.costPrice > 0 
                      ? (((priceData.sellingPrice - priceData.costPrice) / priceData.costPrice) * 100).toFixed(1)
                      : 0}%
                  </span>
                </div>
              </div>
              <div className="flex justify-end gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => {
                    setShowPriceModal(false);
                    setPriceData({ costPrice: 0, sellingPrice: 0 });
                    setPriceProductId('');
                  }}
                  className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                >
                  Update Price
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
