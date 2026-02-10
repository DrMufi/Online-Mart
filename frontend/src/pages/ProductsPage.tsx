import { useState, useEffect, useRef } from 'react';
import { productsApi } from '../services/api';
import { useAuthStore } from '../stores';

interface Product {
  id: string;
  sku: string;
  barcode: string;
  name: string;
  description: string;
  category: string;
  sellingPrice: number;
  costPrice: number;
  unit: string;
  reorderLevel: number;
  reorderQuantity: number;
  taxRate: number;
  isActive: boolean;
}

interface BulkProduct {
  sku: string;
  barcode: string;
  name: string;
  description: string;
  category: string;
  sellingPrice: number;
  costPrice: number;
  unit: string;
  reorderLevel: number;
  reorderQuantity: number;
  taxRate: number;
}

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [showScannerModal, setShowScannerModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [scannedBarcode, setScannedBarcode] = useState('');
  const [scannedProduct, setScannedProduct] = useState<Product | null>(null);
  const [scannerError, setScannerError] = useState('');
  const [formData, setFormData] = useState({
    sku: '',
    barcode: '',
    name: '',
    description: '',
    category: '',
    sellingPrice: 0,
    costPrice: 0,
    unit: 'pcs',
    reorderLevel: 10,
    reorderQuantity: 50,
    taxRate: 0,
    initialStock: 0,
  });
  const [bulkProducts, setBulkProducts] = useState<BulkProduct[]>([
    { sku: '', barcode: '', name: '', description: '', category: '', sellingPrice: 0, costPrice: 0, unit: 'pcs', reorderLevel: 10, reorderQuantity: 50, taxRate: 0 }
  ]);
  const [bulkError, setBulkError] = useState('');
  const [bulkSuccess, setBulkSuccess] = useState('');
  const [bulkScanBarcode, setBulkScanBarcode] = useState('');
  const [bulkScanError, setBulkScanError] = useState('');
  const [scannerMode, setScannerMode] = useState<'search' | 'add'>('search');
  const scannerInputRef = useRef<HTMLInputElement>(null);
  const bulkScannerInputRef = useRef<HTMLInputElement>(null);
  const bulkInputRefs = useRef<(HTMLInputElement | HTMLSelectElement | null)[]>([]);
  const user = useAuthStore((state) => state.user);
  const isAdmin = user?.role === 'admin';

  useEffect(() => {
    fetchProducts();
    fetchCategories();
  }, [search, selectedCategory]);

  useEffect(() => {
    if (showScannerModal && scannerInputRef.current) {
      setTimeout(() => scannerInputRef.current?.focus(), 100);
    }
  }, [showScannerModal]);

  useEffect(() => {
    if (showBulkModal && bulkInputRefs.current[0]) {
      setTimeout(() => bulkInputRefs.current[0]?.focus(), 100);
    }
  }, [showBulkModal]);

  useEffect(() => {
    if (showBulkModal && bulkScannerInputRef.current) {
      setTimeout(() => bulkScannerInputRef.current?.focus(), 100);
    }
  }, [showBulkModal]);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const response = await productsApi.getAll(search, selectedCategory);
      setProducts(response.data);
    } catch (error) {
      console.error('Error fetching products:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const response = await productsApi.getCategories();
      setCategories(response.data);
    } catch (error) {
      console.error('Error fetching categories:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingProduct) {
        await productsApi.update(editingProduct.id, formData);
      } else {
        await productsApi.create(formData);
      }
      setShowModal(false);
      resetForm();
      fetchProducts();
      fetchCategories();
    } catch (error: any) {
      alert(error.response?.data?.message || 'Error saving product');
    }
  };

  const handleSingleProductSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBulkError('');
    setBulkSuccess('');

    const validProducts = bulkProducts.filter(p => p.name && p.sku && p.sellingPrice > 0);
    
    if (validProducts.length === 0) {
      setBulkError('Please add at least one valid product');
      return;
    }

    try {
      let created = 0;
      let failed = 0;

      for (const product of validProducts) {
        try {
          await productsApi.create(product);
          created++;
        } catch {
          failed++;
        }
      }

      setBulkSuccess(`Successfully created ${created} product${created !== 1 ? 's' : ''}${failed > 0 ? `, ${failed} failed` : ''}`);
      fetchProducts();
      fetchCategories();
      
      if (created > 0) {
        // Add new empty row and focus on it
        setBulkProducts([
          ...bulkProducts,
          { sku: '', barcode: '', name: '', description: '', category: '', sellingPrice: 0, costPrice: 0, unit: 'pcs', reorderLevel: 10, reorderQuantity: 50, taxRate: 0 }
        ]);
        setTimeout(() => {
          bulkInputRefs.current[bulkProducts.length]?.focus();
        }, 100);
        setBulkSuccess('');
      }
    } catch (error: any) {
      setBulkError(error.response?.data?.message || 'Error creating products');
    }
  };

  const handleBarcodeScan = async (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && scannedBarcode.trim()) {
      setScannerError('');
      setScannedProduct(null);

      try {
        const response = await productsApi.getByBarcode(scannedBarcode.trim());
        if (response.data) {
          if (scannerMode === 'search') {
            setScannedProduct(response.data);
          } else {
            // Add mode: show success and clear for next scan
            setScannedProduct(response.data);
            setScannerError('Product already exists!');
          }
        } else {
          if (scannerMode === 'add') {
            // Auto-add new product with scanned barcode
            handleQuickAddWithBarcode(scannedBarcode.trim());
          } else {
            setScannerError('Product not found.');
          }
        }
      } catch (error: any) {
        if (error.response?.status === 404) {
          if (scannerMode === 'add') {
            // Auto-add new product with scanned barcode
            handleQuickAddWithBarcode(scannedBarcode.trim());
          } else {
            setScannerError('Product not found.');
          }
        } else {
          setScannerError('Error searching for product');
        }
      }
    }
  };

  const handleQuickAddWithBarcode = (barcode: string) => {
    setFormData({ ...formData, barcode: barcode, sku: barcode });
    setScannedBarcode('');
    setShowScannerModal(false);
    setScannedProduct(null);
    setScannerError('');
    resetForm();
    setShowModal(true);
  };

  const handleAddScannedProduct = () => {
    if (scannedBarcode.trim()) {
      setFormData({ ...formData, barcode: scannedBarcode });
      setScannedProduct(null);
      setScannedBarcode('');
      setShowScannerModal(false);
      resetForm();
      setShowModal(true);
    }
  };

  const handleEdit = (product: Product) => {
    setEditingProduct(product);
    setFormData({
      sku: product.sku,
      barcode: product.barcode,
      name: product.name,
      description: product.description || '',
      category: product.category || '',
      sellingPrice: product.sellingPrice,
      costPrice: product.costPrice || 0,
      unit: product.unit || 'pcs',
      reorderLevel: product.reorderLevel,
      reorderQuantity: product.reorderQuantity,
      taxRate: product.taxRate,
      initialStock: 0, // Don't show initial stock for edit
    });
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to deactivate this product?')) return;
    try {
      await productsApi.delete(id);
      fetchProducts();
    } catch (error) {
      console.error('Error deleting product:', error);
    }
  };

  const resetForm = () => {
    setEditingProduct(null);
    setFormData({
      sku: '',
      barcode: '',
      name: '',
      description: '',
      category: '',
      sellingPrice: 0,
      costPrice: 0,
      unit: 'pcs',
      reorderLevel: 10,
      reorderQuantity: 50,
      taxRate: 0,
      initialStock: 0,
    });
  };

  const addBulkProductRow = () => {
    setBulkProducts([
      ...bulkProducts,
      { sku: '', barcode: '', name: '', description: '', category: '', sellingPrice: 0, costPrice: 0, unit: 'pcs', reorderLevel: 10, reorderQuantity: 50, taxRate: 0 }
    ]);
    setTimeout(() => {
      bulkInputRefs.current[bulkProducts.length]?.focus();
    }, 100);
  };

  const updateBulkProduct = (index: number, field: string, value: any) => {
    const newProducts = [...bulkProducts];
    newProducts[index] = { ...newProducts[index], [field]: value };
    setBulkProducts(newProducts);
    
    // Auto-add new row when SKU is entered in the last row
    if (field === 'sku' && value.trim() && index === bulkProducts.length - 1 && bulkProducts.length < 20) {
      setBulkProducts([
        ...newProducts,
        { sku: '', barcode: '', name: '', description: '', category: '', sellingPrice: 0, costPrice: 0, unit: 'pcs', reorderLevel: 10, reorderQuantity: 50, taxRate: 0 }
      ]);
    }
  };

  const removeBulkProductRow = (index: number) => {
    if (bulkProducts.length > 1) {
      setBulkProducts(bulkProducts.filter((_, i) => i !== index));
    }
  };

  // Handle Enter key navigation in bulk add form
  const handleBulkKeyDown = async (e: React.KeyboardEvent, index: number, field: string, currentValue: string) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      
      // If on SKU or Barcode field, try to search by barcode
      if ((field === 'sku' || field === 'barcode') && currentValue.trim()) {
        try {
          const response = await productsApi.getByBarcode(currentValue.trim());
          if (response.data) {
            // Product found, auto-fill the row
            const product = response.data;
            updateBulkProduct(index, 'sku', product.sku);
            updateBulkProduct(index, 'barcode', product.barcode);
            updateBulkProduct(index, 'name', product.name);
            updateBulkProduct(index, 'category', product.category || '');
            updateBulkProduct(index, 'sellingPrice', product.sellingPrice);
            updateBulkProduct(index, 'costPrice', product.costPrice || 0);
            updateBulkProduct(index, 'unit', product.unit || 'pcs');
            updateBulkProduct(index, 'taxRate', product.taxRate || 0);
            return;
          }
        } catch (error) {
          // Product not found, continue with manual entry
        }
      }
      
      // Move to next field or add new row
      const fields = ['sku', 'barcode', 'name', 'category', 'sellingPrice', 'costPrice', 'unit', 'taxRate'];
      const currentFieldIndex = fields.indexOf(field);
      
      if (currentFieldIndex < fields.length - 1) {
        // Move to next field in same row
        const nextField = fields[currentFieldIndex + 1];
        const input = e.currentTarget.parentElement?.parentElement?.querySelectorAll('input, select')[(currentFieldIndex + 1)] as HTMLElement;
        input?.focus();
      } else {
        // Last field, add new row and focus on it
        if (bulkProducts[index].name && bulkProducts[index].sku) {
          addBulkProductRow();
        } else {
          // Move to name field if it's empty
          const nameInput = e.currentTarget.parentElement?.parentElement?.querySelector('input[placeholder="Product Name"]') as HTMLElement;
          nameInput?.focus();
        }
      }
    }
  };

  const handleBulkBarcodeScan = async (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && bulkScanBarcode.trim()) {
      setBulkScanError('');
      
      try {
        const response = await productsApi.getByBarcode(bulkScanBarcode.trim());
        if (response.data) {
          // Product found, add as new row
          const product = response.data;
          setBulkProducts([
            ...bulkProducts,
            {
              sku: product.sku,
              barcode: product.barcode,
              name: product.name,
              description: product.description || '',
              category: product.category || '',
              sellingPrice: product.sellingPrice,
              costPrice: product.costPrice || 0,
              unit: product.unit || 'pcs',
              reorderLevel: product.reorderLevel,
              reorderQuantity: product.reorderQuantity,
              taxRate: product.taxRate || 0
            }
          ]);
          setBulkScanBarcode('');
          // Focus on the new row's name field for editing
          setTimeout(() => {
            const nameInput = document.querySelector('input[placeholder="Product Name"]') as HTMLInputElement;
            if (nameInput) {
              const inputs = document.querySelectorAll('input[placeholder="Product Name"]');
              (inputs[inputs.length - 1] as HTMLInputElement)?.focus();
            }
          }, 100);
        }
      } catch (error) {
        // Product not found, create new row with barcode
        setBulkProducts([
          ...bulkProducts,
          {
            sku: bulkScanBarcode.trim(),
            barcode: bulkScanBarcode.trim(),
            name: '',
            description: '',
            category: '',
            sellingPrice: 0,
            costPrice: 0,
            unit: 'pcs',
            reorderLevel: 10,
            reorderQuantity: 50,
            taxRate: 0
          }
        ]);
        setBulkScanBarcode('');
        // Focus on the new row's name field
        setTimeout(() => {
          const inputs = document.querySelectorAll('input[placeholder="Product Name"]');
          (inputs[inputs.length - 1] as HTMLInputElement)?.focus();
        }, 100);
      }
    }
  };

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Products Management</h1>
        {isAdmin && (
          <div className="flex gap-2">
            <button
              onClick={() => {
                setScannerMode('search');
                setShowScannerModal(true);
              }}
              className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 flex items-center gap-2"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M3 4a1 1 0 011-1h3a1 1 0 011 1v12a1 1 0 01-1 1H4a1 1 0 01-1-1V4zm1 0v12h8V4H4z" clipRule="evenodd" />
                <path d="M6 8h4M6 10h2M6 12h4M10 8h2M10 10h2M10 12h2" stroke="currentColor" strokeWidth="1" />
              </svg>
              Scan
            </button>
            <button
              onClick={() => {
                setScannerMode('add');
                setShowScannerModal(true);
              }}
              className="bg-teal-600 text-white px-4 py-2 rounded-lg hover:bg-teal-700 flex items-center gap-2"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
              </svg>
              Quick Add
            </button>
            <button
              onClick={() => {
                setShowBulkModal(true);
                setBulkError('');
                setBulkSuccess('');
              }}
              className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700"
            >
              Bulk Add
            </button>
            <button
              onClick={() => {
                resetForm();
                setShowModal(true);
              }}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
            >
              Add Product
            </button>
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="flex gap-4 mb-6">
        <input
          type="text"
          placeholder="Search products..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="border border-gray-300 rounded-lg px-4 py-2 flex-1"
        />
        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="border border-gray-300 rounded-lg px-4 py-2"
        >
          <option value="">All Categories</option>
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      {/* Products Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="min-w-full">
          <thead className="bg-gray-100">
            <tr>
              <th className="px-4 py-3 text-left text-sm font-semibold">SKU</th>
              <th className="px-4 py-3 text-left text-sm font-semibold">Name</th>
              <th className="px-4 py-3 text-left text-sm font-semibold">Category</th>
              <th className="px-4 py-3 text-right text-sm font-semibold">Price</th>
              <th className="px-4 py-3 text-right text-sm font-semibold">Cost</th>
              <th className="px-4 py-3 text-center text-sm font-semibold">Stock</th>
              <th className="px-4 py-3 text-center text-sm font-semibold">Status</th>
              {isAdmin && (
                <th className="px-4 py-3 text-center text-sm font-semibold">Actions</th>
              )}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={isAdmin ? 8 : 7} className="px-4 py-8 text-center text-gray-500">
                  Loading...
                </td>
              </tr>
            ) : products.length === 0 ? (
              <tr>
                <td colSpan={isAdmin ? 8 : 7} className="px-4 py-8 text-center text-gray-500">
                  No products found
                </td>
              </tr>
            ) : (
              products.map((product) => (
                <tr key={product.id} className="border-t hover:bg-gray-50">
                  <td className="px-4 py-3 text-sm">{product.sku}</td>
                  <td className="px-4 py-3 text-sm">
                    <div>
                      <div className="font-medium">{product.name}</div>
                      <div className="text-gray-500 text-xs">{product.barcode}</div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-sm">{product.category || '-'}</td>
                  <td className="px-4 py-3 text-sm text-right font-medium">
                    PKR {Number(product.sellingPrice).toFixed(2)}
                  </td>
                  <td className="px-4 py-3 text-sm text-right text-gray-500">
                    PKR {Number(product.costPrice).toFixed(2)}
                  </td>
                  <td className="px-4 py-3 text-sm text-center">{product.reorderLevel}</td>
                  <td className="px-4 py-3 text-sm text-center">
                    <span
                      className={`px-2 py-1 rounded-full text-xs ${
                        product.isActive
                          ? 'bg-green-100 text-green-800'
                          : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {product.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  {isAdmin && (
                    <td className="px-4 py-3 text-sm text-center">
                      <button
                        onClick={() => handleEdit(product)}
                        className="text-blue-600 hover:text-blue-800 mr-3"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(product.id)}
                        className="text-red-600 hover:text-red-800"
                      >
                        Delete
                      </button>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Single Product Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-bold mb-4">
              {editingProduct ? 'Edit Product' : 'Add New Product'}
            </h2>
            <form onSubmit={handleSubmit}>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">SKU *</label>
                  <input
                    type="text"
                    required
                    value={formData.sku}
                    onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                    className="w-full border border-gray-300 rounded px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Barcode</label>
                  <input
                    type="text"
                    value={formData.barcode}
                    onChange={(e) => setFormData({ ...formData, barcode: e.target.value })}
                    className="w-full border border-gray-300 rounded px-3 py-2"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-sm font-medium mb-1">Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full border border-gray-300 rounded px-3 py-2"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-sm font-medium mb-1">Description</label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="w-full border border-gray-300 rounded px-3 py-2"
                    rows={2}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Category</label>
                  <input
                    type="text"
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full border border-gray-300 rounded px-3 py-2"
                    list="categories"
                  />
                  <datalist id="categories">
                    {categories.map((cat) => (
                      <option key={cat} value={cat} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Unit</label>
                  <select
                    value={formData.unit}
                    onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                    className="w-full border border-gray-300 rounded px-3 py-2"
                  >
                    <option value="pcs">Pieces</option>
                    <option value="kg">Kilogram</option>
                    <option value="g">Gram</option>
                    <option value="L">Liter</option>
                    <option value="ml">Milliliter</option>
                    <option value="box">Box</option>
                    <option value="pack">Pack</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Selling Price *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={formData.sellingPrice}
                    onChange={(e) =>
                      setFormData({ ...formData, sellingPrice: parseFloat(e.target.value) })
                    }
                    className="w-full border border-gray-300 rounded px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Cost Price</label>
                  <input
                    type="number"
                    step="0.01"
                    value={formData.costPrice}
                    onChange={(e) =>
                      setFormData({ ...formData, costPrice: parseFloat(e.target.value) })
                    }
                    className="w-full border border-gray-300 rounded px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Tax Rate (%)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={formData.taxRate}
                    onChange={(e) =>
                      setFormData({ ...formData, taxRate: parseFloat(e.target.value) })
                    }
                    className="w-full border border-gray-300 rounded px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Reorder Level</label>
                  <input
                    type="number"
                    value={formData.reorderLevel}
                    onChange={(e) =>
                      setFormData({ ...formData, reorderLevel: parseInt(e.target.value) })
                    }
                    className="w-full border border-gray-300 rounded px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Reorder Quantity</label>
                  <input
                    type="number"
                    value={formData.reorderQuantity}
                    onChange={(e) =>
                      setFormData({ ...formData, reorderQuantity: parseInt(e.target.value) })
                    }
                    className="w-full border border-gray-300 rounded px-3 py-2"
                  />
                </div>
                {!editingProduct && (
                  <div>
                    <label className="block text-sm font-medium mb-1">Initial Stock</label>
                    <input
                      type="number"
                      min="0"
                      value={formData.initialStock}
                      onChange={(e) =>
                        setFormData({ ...formData, initialStock: parseInt(e.target.value) || 0 })
                      }
                      className="w-full border border-gray-300 rounded px-3 py-2"
                      placeholder="0"
                    />
                    <span className="text-xs text-gray-500">Stock will be added automatically</span>
                  </div>
                )}
              </div>
              <div className="flex justify-end gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  {editingProduct ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bulk Add Modal */}
      {showBulkModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-6xl max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-bold mb-4">Bulk Add Products</h2>
            <p className="text-sm text-gray-600 mb-4">
              Tip: Scan/enter barcode and press Enter to auto-fill existing products. 
              Press Enter in the last field to add a new row automatically.
            </p>
            
            {bulkError && (
              <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
                {bulkError}
              </div>
            )}
            
            {bulkSuccess && (
              <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded mb-4">
                {bulkSuccess}
              </div>
            )}

            {/* Bulk Add Barcode Scanner */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
              <div className="flex items-center gap-2 mb-2">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-blue-600" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M3 4a1 1 0 011-1h3a1 1 0 011 1v12a1 1 0 01-1 1H4a1 1 0 01-1-1V4zm1 0v12h8V4H4z" clipRule="evenodd" />
                  <path d="M6 8h4M6 10h2M6 12h4M10 8h2M10 10h2M10 12h2" stroke="currentColor" strokeWidth="1" />
                </svg>
                <span className="font-medium text-blue-700">Quick Add with Scanner</span>
              </div>
              <input
                ref={bulkScannerInputRef}
                type="text"
                value={bulkScanBarcode}
                onChange={(e) => setBulkScanBarcode(e.target.value)}
                onKeyDown={handleBulkBarcodeScan}
                className="w-full border border-blue-300 rounded-lg px-4 py-3 text-lg font-mono"
                placeholder="Scan barcode to add product..."
                autoFocus
              />
              <p className="text-sm text-blue-600 mt-2">
                Scan a barcode to quickly add products. If the product exists, it will be copied. Otherwise, a new row will be created.
              </p>
            </div>

            <form onSubmit={handleSingleProductSubmit}>
              <div className="overflow-x-auto">
                <table className="min-w-full">
                  <thead className="bg-gray-100">
                    <tr>
                      <th className="px-2 py-2 text-left text-xs font-semibold">SKU *</th>
                      <th className="px-2 py-2 text-left text-xs font-semibold">Barcode</th>
                      <th className="px-2 py-2 text-left text-xs font-semibold">Name *</th>
                      <th className="px-2 py-2 text-left text-xs font-semibold">Category</th>
                      <th className="px-2 py-2 text-right text-xs font-semibold">Price *</th>
                      <th className="px-2 py-2 text-right text-xs font-semibold">Cost</th>
                      <th className="px-2 py-2 text-center text-xs font-semibold">Unit</th>
                      <th className="px-2 py-2 text-center text-xs font-semibold">Tax %</th>
                      <th className="px-2 py-2 text-center text-xs font-semibold"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {bulkProducts.map((product, index) => (
                      <tr key={index} className="border-t">
                        <td className="px-2 py-1">
                          <input
                            ref={(el) => { bulkInputRefs.current[index] = el; }}
                            type="text"
                            value={product.sku}
                            onChange={(e) => updateBulkProduct(index, 'sku', e.target.value)}
                            onKeyDown={(e) => handleBulkKeyDown(e, index, 'sku', product.sku)}
                            className="w-full border border-gray-300 rounded px-2 py-1 text-sm"
                            placeholder="SKU"
                          />
                        </td>
                        <td className="px-2 py-1">
                          <input
                            ref={(el) => { bulkInputRefs.current[index + 1000] = el; }}
                            type="text"
                            value={product.barcode}
                            onChange={(e) => updateBulkProduct(index, 'barcode', e.target.value)}
                            onKeyDown={(e) => handleBulkKeyDown(e, index, 'barcode', product.barcode)}
                            className="w-full border border-gray-300 rounded px-2 py-1 text-sm"
                            placeholder="Barcode"
                          />
                        </td>
                        <td className="px-2 py-1">
                          <input
                            ref={(el) => { bulkInputRefs.current[index + 2000] = el; }}
                            type="text"
                            value={product.name}
                            onChange={(e) => updateBulkProduct(index, 'name', e.target.value)}
                            onKeyDown={(e) => handleBulkKeyDown(e, index, 'name', product.name)}
                            className="w-full border border-gray-300 rounded px-2 py-1 text-sm"
                            placeholder="Product Name"
                          />
                        </td>
                        <td className="px-2 py-1">
                          <input
                            ref={(el) => { bulkInputRefs.current[index + 3000] = el; }}
                            type="text"
                            value={product.category}
                            onChange={(e) => updateBulkProduct(index, 'category', e.target.value)}
                            onKeyDown={(e) => handleBulkKeyDown(e, index, 'category', product.category)}
                            className="w-full border border-gray-300 rounded px-2 py-1 text-sm"
                            placeholder="Category"
                            list="categories"
                          />
                        </td>
                        <td className="px-2 py-1">
                          <input
                            ref={(el) => { bulkInputRefs.current[index + 4000] = el; }}
                            type="number"
                            step="0.01"
                            value={product.sellingPrice}
                            onChange={(e) => updateBulkProduct(index, 'sellingPrice', parseFloat(e.target.value))}
                            onKeyDown={(e) => handleBulkKeyDown(e, index, 'sellingPrice', product.sellingPrice.toString())}
                            className="w-full border border-gray-300 rounded px-2 py-1 text-sm text-right"
                            placeholder="0.00"
                          />
                        </td>
                        <td className="px-2 py-1">
                          <input
                            ref={(el) => { bulkInputRefs.current[index + 5000] = el; }}
                            type="number"
                            step="0.01"
                            value={product.costPrice}
                            onChange={(e) => updateBulkProduct(index, 'costPrice', parseFloat(e.target.value))}
                            onKeyDown={(e) => handleBulkKeyDown(e, index, 'costPrice', product.costPrice.toString())}
                            className="w-full border border-gray-300 rounded px-2 py-1 text-sm text-right"
                            placeholder="0.00"
                          />
                        </td>
                        <td className="px-2 py-1">
                          <select
                            ref={(el: HTMLSelectElement | null) => { bulkInputRefs.current[index + 6000] = el; }}
                            value={product.unit}
                            onChange={(e) => updateBulkProduct(index, 'unit', e.target.value)}
                            onKeyDown={(e) => handleBulkKeyDown(e, index, 'unit', product.unit)}
                            className="w-full border border-gray-300 rounded px-2 py-1 text-sm"
                          >
                            <option value="pcs">pcs</option>
                            <option value="kg">kg</option>
                            <option value="g">g</option>
                            <option value="L">L</option>
                            <option value="ml">ml</option>
                          </select>
                        </td>
                        <td className="px-2 py-1">
                          <input
                            ref={(el) => { bulkInputRefs.current[index + 7000] = el; }}
                            type="number"
                            step="0.01"
                            value={product.taxRate}
                            onChange={(e) => updateBulkProduct(index, 'taxRate', parseFloat(e.target.value))}
                            onKeyDown={(e) => handleBulkKeyDown(e, index, 'taxRate', product.taxRate.toString())}
                            className="w-full border border-gray-300 rounded px-2 py-1 text-sm text-center"
                            placeholder="0"
                          />
                        </td>
                        <td className="px-2 py-1 text-center">
                          <button
                            type="button"
                            onClick={() => removeBulkProductRow(index)}
                            className="text-red-600 hover:text-red-800"
                            disabled={bulkProducts.length === 1}
                          >
                            ×
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex gap-4 mt-4">
                <button
                  type="button"
                  onClick={addBulkProductRow}
                  className="text-blue-600 hover:text-blue-800 text-sm"
                >
                  + Add Another Row
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setBulkProducts([
                      ...bulkProducts,
                      { sku: '', barcode: '', name: '', description: '', category: '', sellingPrice: 0, costPrice: 0, unit: 'pcs', reorderLevel: 10, reorderQuantity: 50, taxRate: 0 }
                    ]);
                    setTimeout(() => {
                      bulkInputRefs.current[bulkProducts.length]?.focus();
                    }, 100);
                  }}
                  className="text-green-600 hover:text-green-800 text-sm"
                >
                  + Add Row & Focus
                </button>
              </div>

              <div className="flex justify-end gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => {
                    setShowBulkModal(false);
                    setBulkProducts([{ sku: '', barcode: '', name: '', description: '', category: '', sellingPrice: 0, costPrice: 0, unit: 'pcs', reorderLevel: 10, reorderQuantity: 50, taxRate: 0 }]);
                    setBulkError('');
                    setBulkSuccess('');
                  }}
                  className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
                >
                  Create Products
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Barcode Scanner Modal */}
      {showScannerModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h2 className="text-xl font-bold mb-4">
              {scannerMode === 'add' ? 'Quick Add Product' : 'Find Product'}
            </h2>
            
            <div className="mb-4">
              <label className="block text-sm font-medium mb-1">
                {scannerMode === 'add' 
                  ? 'Scan barcode to add new product' 
                  : 'Scan barcode to find product'}
              </label>
              <input
                ref={scannerInputRef}
                type="text"
                value={scannedBarcode}
                onChange={(e) => setScannedBarcode(e.target.value)}
                onKeyDown={handleBarcodeScan}
                className="w-full border border-gray-300 rounded-lg px-4 py-3 text-lg font-mono"
                placeholder="Scan barcode here..."
                autoFocus
              />
              <p className="text-sm text-gray-500 mt-2">
                Use a barcode scanner or type the barcode and press Enter
              </p>
            </div>

            {scannerError && (
              <div className={`px-4 py-3 rounded mb-4 ${scannerError.includes('already') ? 'bg-yellow-100 border border-yellow-400 text-yellow-700' : 'bg-red-100 border border-red-400 text-red-700'}`}>
                {scannerError}
                {scannerError.includes('not found') && (
                  <button
                    onClick={() => handleQuickAddWithBarcode(scannedBarcode)}
                    className="ml-2 text-blue-600 hover:text-blue-800 underline"
                  >
                    Add New Product
                  </button>
                )}
              </div>
            )}

            {scannedProduct && (
              <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded mb-4">
                <div className="font-bold">{scannedProduct.name}</div>
                <div className="text-sm">SKU: {scannedProduct.sku}</div>
                <div className="text-sm">Price: PKR {Number(scannedProduct.sellingPrice).toFixed(2)}</div>
                {scannerMode === 'search' && (
                  <button
                    onClick={() => handleEdit(scannedProduct)}
                    className="mt-2 text-blue-600 hover:text-blue-800 text-sm underline"
                  >
                    Edit Product
                  </button>
                )}
              </div>
            )}

            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => {
                  setShowScannerModal(false);
                  setScannedBarcode('');
                  setScannedProduct(null);
                  setScannerError('');
                }}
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
