import { useState, useEffect, useRef } from 'react';
import { posApi, salesApi, cashDrawerApi } from '../services/api';
import { usePOSStore, useNetworkStore, useAuthStore } from '../stores';
import { syncService } from '../services/sync';
import toast from 'react-hot-toast';

// Format currency in PKR
const formatPKR = (amount: number) => {
  return new Intl.NumberFormat('en-PK', {
    style: 'currency',
    currency: 'PKR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
};

function POSPage() {
  const { user } = useAuthStore();
  const { status } = useNetworkStore();
  const {
    cartItems,
    addToCart,
    updateCartItem,
    removeFromCart,
    clearCart,
    getCartTotal,
    discountPercent,
    setDiscountPercent,
    paymentMethod,
    setPaymentMethod,
    searchQuery,
    setSearchQuery,
  } = usePOSStore();

  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [categories, setCategories] = useState<string[]>([]);
  const [showCustomerModal, setShowCustomerModal] = useState(false);
  const [customerInfo, setCustomerInfo] = useState({ name: '', phone: '' });
  const [showRefundModal, setShowRefundModal] = useState(false);
  const [refundInvoice, setRefundInvoice] = useState('');
  const [refundReason, setRefundReason] = useState('');
  const [refundSale, setRefundSale] = useState<any>(null);
  const [refundLoading, setRefundLoading] = useState(false);
  
  // Payment modal state
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [amountReceived, setAmountReceived] = useState('');
  const [amountReceivedNum, setAmountReceivedNum] = useState(0);
  const paymentInputRef = useRef<HTMLInputElement>(null);

  // Drawer status state
  const [drawerStatus, setDrawerStatus] = useState<{ isOpen: boolean; balance?: number } | null>(null);

  const barcodeInputRef = useRef<HTMLInputElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Fetch drawer status on mount
  useEffect(() => {
    const fetchDrawerStatus = async () => {
      try {
        const response = await cashDrawerApi.getSession();
        setDrawerStatus(response.data);
      } catch (err) {
        console.error('Failed to fetch drawer status:', err);
        setDrawerStatus(null);
      }
    };
    fetchDrawerStatus();
  }, []);

  // Fetch products
  useEffect(() => {
    const fetchProducts = async () => {
      setLoading(true);
      try {
        const response = await posApi.searchProducts(searchQuery || '');
        setProducts(response.data);
        const cats = [...new Set(response.data.map((p: any) => p.category).filter(Boolean))];
        setCategories(cats as string[]);
      } catch (error) {
        console.error('Failed to fetch products:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, [searchQuery]);

  // Focus barcode input on mount
  useEffect(() => {
    if (barcodeInputRef.current) {
      barcodeInputRef.current.focus();
    }
  }, []);

  // Focus payment input when modal opens
  useEffect(() => {
    if (showPaymentModal && paymentInputRef.current) {
      setTimeout(() => {
        paymentInputRef.current?.focus();
      }, 100);
    }
  }, [showPaymentModal]);

  // Handle barcode scan
  const handleBarcodeScan = async (barcode: string) => {
    try {
      const response = await posApi.getProductByBarcode(barcode);
      const product = response.data;

      if (product) {
        addToCartItem(product);
        toast.success(`Added: ${product.name}`);
      } else {
        toast.error('Product not found');
      }
    } catch (error) {
      const localProduct = products.find((p) => p.barcode === barcode);
      if (localProduct) {
        addToCartItem(localProduct);
        toast.success(`Added: ${localProduct.name}`);
      } else {
        toast.error('Product not found');
      }
    }
  };

  const addToCartItem = (product: any) => {
    const existingItem = cartItems.find((item) => item.productId === product.id);

    if (existingItem) {
      updateCartItem(existingItem.id, {
        quantity: existingItem.quantity + 1,
      });
    } else {
      addToCart({
        productId: product.id,
        productName: product.name,
        productSku: product.sku,
        quantity: 1,
        unitPrice: product.sellingPrice,
        discountPercent: 0,
        taxRate: product.taxRate || 0,
      });
    }
  };

  const handleProductClick = (product: any) => {
    addToCartItem(product);
  };

  const handleQuantityChange = (itemId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(itemId);
    } else {
      updateCartItem(itemId, { quantity });
    }
  };

  const handleItemDiscountChange = (itemId: string, discount: number) => {
    updateCartItem(itemId, { discountPercent: Math.min(100, Math.max(0, discount)) });
  };

  // Auto-print receipt when sale completes
  const printThermalReceipt = (sale: any) => {
    const receiptContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Receipt</title>
        <style>
          @page { size: 58mm auto; margin: 0; }
          @media print {
            body { width: 58mm; margin: 0; padding: 2mm; font-family: 'Courier New', monospace; font-size: 10px; }
            .no-print { display: none !important; }
          }
          body { width: 58mm; margin: 0; padding: 2mm; font-family: 'Courier New', monospace; font-size: 10px; }
          .text-center { text-align: center; }
          .text-right { text-align: right; }
          .bold { font-weight: bold; }
          .divider { border-bottom: 1px dashed #000; margin: 4px 0; }
          table { width: 100%; border-collapse: collapse; }
        </style>
      </head>
      <body>
        <div class="text-center">
          <div class="bold" style="font-size: 14px;">SWISS MART</div>
          <div>Nehar Chock, Main Swabi Road Mardan</div>
          <div>Near Hascol Petrol Pump</div>
        </div>
        <div class="divider"></div>
        <div>Invoice: ${sale.invoiceNumber || sale.offlineId || 'N/A'}</div>
        <div>Date: ${new Date(sale.createdAt).toLocaleDateString()}</div>
        <div>Time: ${new Date(sale.createdAt).toLocaleTimeString()}</div>
        ${sale.createdBy ? `<div>Cashier: ${sale.createdBy.fullName || sale.createdBy.username}</div>` : ''}
        <div class="divider"></div>
        
        ${sale.items?.map((item: any) => `
          <div style="margin-bottom: 4px;">
            <div>${(item.productName || '').substring(0, 20)}</div>
            <div style="display: flex; justify-content: space-between;">
              <span>${item.quantity} x ${Number(item.unitPrice || 0).toFixed(2)}</span>
              <span>${Number((item.quantity || 1) * (item.unitPrice || 0)).toFixed(2)}</span>
            </div>
          </div>
        `).join('')}
        
        <div class="divider"></div>
        <div style="display: flex; justify-content: space-between;">
          <span>Subtotal</span>
          <span>${Number(sale.subtotal || sale.totalAmount).toFixed(2)}</span>
        </div>
        ${sale.discountAmount > 0 ? `
        <div style="display: flex; justify-content: space-between; color: red;">
          <span>Discount</span>
          <span>-${Number(sale.discountAmount).toFixed(2)}</span>
        </div>
        ` : ''}
        ${sale.taxAmount > 0 ? `
        <div style="display: flex; justify-content: space-between;">
          <span>Tax</span>
          <span>${Number(sale.taxAmount).toFixed(2)}</span>
        </div>
        ` : ''}
        <div class="divider"></div>
        <div style="display: flex; justify-content: space-between; font-weight: bold; font-size: 12px;">
          <span>TOTAL</span>
          <span>${Number(sale.totalAmount).toFixed(2)}</span>
        </div>
        ${(sale.amountReceived > 0 || sale.changeAmount > 0) ? `
        <div style="display: flex; justify-content: space-between;">
          <span>Received</span>
          <span>${Number(sale.amountReceived || sale.amountReceivedNum || 0).toFixed(2)}</span>
        </div>
        <div style="display: flex; justify-content: space-between; color: green;">
          <span>Change</span>
          <span>${Number(sale.changeAmount || sale.change || 0).toFixed(2)}</span>
        </div>
        ` : ''}
        <div class="divider"></div>
        <div style="text-align: center;">
          <div>Payment: ${(sale.paymentMethod || '').toUpperCase()}</div>
        </div>
        ${sale.customerName ? `<div>Customer: ${sale.customerName}</div>` : ''}
        <div class="divider"></div>
        <div class="text-center" style="font-size: 9px;">
          <div>*** THANK YOU ***</div>
        </div>
        <div class="no-print text-center" style="margin-top: 10px;">
          <button onclick="window.print()" style="padding: 5px 10px;">🖨 Print</button>
        </div>
      </body>
      </html>
    `;
    
    // Open new window for printing
    const printWindow = window.open('', '_blank', 'width=300,height=500');
    if (printWindow) {
      printWindow.document.write(receiptContent);
      printWindow.document.close();
      
      // Auto-print after content loads
      printWindow.onload = () => {
        printWindow.focus();
        printWindow.print();
      };
    }
  };

  // Trigger cash drawer
  const triggerDrawer = async () => {
    try {
      await cashDrawerApi.trigger();
    } catch (err) {
      console.error('Failed to trigger drawer:', err);
    }
  };

  // Open payment modal
  const openPaymentModal = () => {
    if (cartItems.length === 0) {
      toast.error('Cart is empty');
      return;
    }
    setAmountReceived('');
    setAmountReceivedNum(0);
    setShowPaymentModal(true);
  };

  // Handle amount received input
  const handleAmountReceivedChange = (value: string) => {
    setAmountReceived(value);
    // Remove non-numeric characters except digits
    const numValue = parseInt(value.replace(/\D/g, '')) || 0;
    setAmountReceivedNum(numValue);
  };

  // Quick amount buttons
  const quickAmounts = [100, 200, 500, 1000, 2000, 5000];
  
  const handleQuickAmount = (amount: number) => {
    const newAmount = amountReceivedNum + amount;
    setAmountReceivedNum(newAmount);
    setAmountReceived(newAmount.toString());
  };

  // Complete payment
  const handlePaymentConfirm = async () => {
    setProcessing(true);
    setShowPaymentModal(false);

    try {
      const cartTotal = getCartTotal();
      const subtotal = cartItems.reduce((sum, item) => {
        const itemTotal = item.quantity * item.unitPrice;
        const discount = itemTotal * (item.discountPercent / 100);
        return sum + (itemTotal - discount);
      }, 0);
      
      const discountAmount = subtotal * (discountPercent / 100);
      const totalAmount = cartTotal;

      const saleData = {
        counterId: undefined,
        items: cartItems.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          discountPercent: item.discountPercent,
          taxRate: item.taxRate,
        })),
        discountPercent,
        paymentMethod,
        customerName: customerInfo.name,
        customerPhone: customerInfo.phone,
      };

      // Trigger drawer for cash payments
      if (paymentMethod === 'cash') {
        triggerDrawer();
      }

      if (status.isOnline) {
        const response = await posApi.processSale(saleData, false);
        clearCart();
        setCustomerInfo({ name: '', phone: '' });
        toast.success('Sale completed!');
        // Refresh drawer status
        const drawerRes = await cashDrawerApi.getSession();
        setDrawerStatus(drawerRes.data);
        // Auto-print thermal receipt
        printThermalReceipt(response.data);
      } else {
        const offlineId = await syncService.saveOfflineSale({
          ...saleData,
          subtotal,
          discountAmount,
          taxAmount: 0,
          totalAmount,
        });

        clearCart();
        setCustomerInfo({ name: '', phone: '' });
        toast.success('Sale saved offline');
        // Auto-print thermal receipt for offline sale too
        printThermalReceipt({
          offlineId,
          ...saleData,
          subtotal,
          discountAmount,
          taxAmount: 0,
          totalAmount,
          createdAt: new Date(),
          createdBy: user,
        });
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to process sale');
    } finally {
      setProcessing(false);
      setAmountReceived('');
      setAmountReceivedNum(0);
    }
  };

  // Handle refund lookup
  const handleRefundLookup = async () => {
    if (!refundInvoice.trim()) {
      toast.error('Please enter invoice number');
      return;
    }
    try {
      setRefundLoading(true);
      const response = await salesApi.getByInvoice(refundInvoice);
      const sale = response.data;
      if (sale.status === 'refunded') {
        toast.error('This sale has already been refunded');
        return;
      }
      if (sale.status !== 'completed') {
        toast.error('Only completed sales can be refunded');
        return;
      }
      setRefundSale(sale);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Sale not found');
      setRefundSale(null);
    } finally {
      setRefundLoading(false);
    }
  };

  // Process refund
  const handleRefund = async () => {
    if (!refundSale || !refundReason.trim()) {
      toast.error('Please provide a reason for refund');
      return;
    }
    try {
      setRefundLoading(true);
      await salesApi.refund(refundSale.id, { reason: refundReason });
      toast.success('Refund processed successfully');
      setShowRefundModal(false);
      setRefundInvoice('');
      setRefundReason('');
      setRefundSale(null);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to process refund');
    } finally {
      setRefundLoading(false);
    }
  };

  // Open refund modal
  const openRefundModal = () => {
    setRefundInvoice('');
    setRefundReason('');
    setRefundSale(null);
    setShowRefundModal(true);
  };

  const cartTotal = getCartTotal();
  const subtotal = cartItems.reduce((sum, item) => {
    const itemTotal = item.quantity * item.unitPrice;
    const discount = itemTotal * (item.discountPercent / 100);
    return sum + (itemTotal - discount);
  }, 0);
  const totalDiscount = cartItems.reduce((sum, item) => {
    return sum + (item.quantity * item.unitPrice * (item.discountPercent / 100));
  }, 0) + (subtotal * (discountPercent / 100));
  
  const change = Math.max(0, amountReceivedNum - cartTotal);
  const isExactAmount = amountReceivedNum === cartTotal && amountReceivedNum > 0;
  const isInsufficientAmount = amountReceivedNum > 0 && amountReceivedNum < cartTotal;

  const filteredProducts = selectedCategory
    ? products.filter((p) => p.category === selectedCategory)
    : products;

  return (
    <div className="h-[calc(100vh-4rem)] flex bg-gray-100">
      {/* Left Panel - Products */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Search Bar & Categories */}
        <div className="p-3 bg-white border-b shadow-sm">
          <div className="flex gap-2">
            <input
              ref={barcodeInputRef}
              type="text"
              placeholder="Scan barcode..."
              className="input flex-1 text-sm"
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  handleBarcodeScan(e.currentTarget.value);
                  e.currentTarget.value = '';
                }
              }}
            />
            <input
              ref={searchInputRef}
              type="text"
              placeholder="Search..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="input flex-1 text-sm"
            />
          </div>
          <div className="flex gap-2 mt-2 overflow-x-auto">
            <button
              onClick={() => setSelectedCategory(null)}
              className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap ${
                selectedCategory === null ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700'
              }`}
            >
              All
            </button>
            {categories.map((cat) => (
              <button
                key={cat as string}
                onClick={() => setSelectedCategory(cat as string)}
                className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap ${
                  selectedCategory === cat ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700'
                }`}
              >
                {cat as string}
              </button>
            ))}
          </div>
        </div>

        {/* Product Grid */}
        <div className="flex-1 overflow-auto p-2">
          <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2">
            {loading ? (
              <div className="col-span-full text-center py-8 text-gray-500">Loading...</div>
            ) : filteredProducts.length === 0 ? (
              <div className="col-span-full text-center py-8 text-gray-500">No products</div>
            ) : (
              filteredProducts.map((product) => (
                <button
                  key={product.id}
                  onClick={() => handleProductClick(product)}
                  className="bg-white rounded-lg p-2 text-left border hover:shadow-md transition-shadow"
                >
                  <div className="font-medium text-sm truncate text-gray-900">{product.name}</div>
                  <div className="text-xs text-gray-500">{product.sku}</div>
                  <div className="text-sm font-bold text-blue-600 mt-1">{formatPKR(product.sellingPrice)}</div>
                </button>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Right Panel - Cart (Compact) */}
      <div className="w-80 bg-white border-l flex flex-col shadow-lg">
        {/* Cart Header */}
        <div className="p-3 bg-blue-600 text-white">
          <div className="flex items-center justify-between">
            <h2 className="font-bold">Current Sale</h2>
            <div className="flex gap-1">
              <button
                onClick={openRefundModal}
                className="text-xs bg-red-500 hover:bg-red-600 px-2 py-0.5 rounded"
                title="Refund"
              >
                ↩
              </button>
              {status.isOnline ? (
                <span className="text-xs bg-green-500 px-2 py-0.5 rounded-full">Online</span>
              ) : (
                <span className="text-xs bg-red-500 px-2 py-0.5 rounded-full">Offline</span>
              )}
            </div>
          </div>
          <div className="flex items-center justify-between mt-1">
            <div className="text-xs text-blue-100">{cartItems.length} item{cartItems.length !== 1 ? 's' : ''}</div>
            {/* Drawer Status */}
            <div className="flex items-center gap-1">
              {drawerStatus?.isOpen ? (
                <span className="text-xs bg-green-400 px-2 py-0.5 rounded-full flex items-center gap-1" title={`Drawer: ${formatPKR(drawerStatus.balance || 0)}`}>
                  <span className="w-1.5 h-1.5 bg-green-600 rounded-full"></span>
                  Drawer
                </span>
              ) : (
                <span className="text-xs bg-red-400 px-2 py-0.5 rounded-full" title="Drawer Closed">
                  Closed
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Cart Items (Compact) */}
        <div className="flex-1 overflow-auto p-2">
          {cartItems.length === 0 ? (
            <div className="text-center py-6 text-gray-400 text-sm">
              <div className="text-3xl mb-2">🛒</div>
              Cart empty
            </div>
          ) : (
            <div className="space-y-2">
              {cartItems.map((item) => (
                <div key={item.id} className="flex items-center gap-2 p-2 bg-gray-50 rounded-lg text-sm">
                  <div className="flex-1 min-w-0">
                    <div className="font-medium truncate text-gray-900 text-xs">{item.productName}</div>
                    <div className="text-xs text-gray-500">{formatPKR(item.unitPrice)}</div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleQuantityChange(item.id, item.quantity - 1)}
                      className="w-6 h-6 rounded bg-gray-200 text-gray-600 text-xs flex items-center justify-center"
                    >
                      -
                    </button>
                    <span className="w-6 text-center text-xs font-medium">{item.quantity}</span>
                    <button
                      onClick={() => handleQuantityChange(item.id, item.quantity + 1)}
                      className="w-6 h-6 rounded bg-gray-200 text-gray-600 text-xs flex items-center justify-center"
                    >
                      +
                    </button>
                  </div>
                  <div className="text-right w-16">
                    <div className="font-bold text-xs">{formatPKR(item.quantity * item.unitPrice)}</div>
                    {item.discountPercent > 0 && <div className="text-xs text-green-600">-{item.discountPercent}%</div>}
                  </div>
                  <button
                    onClick={() => removeFromCart(item.id)}
                    className="text-red-500 p-1"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Cart Footer (Compact) */}
        <div className="p-3 border-t bg-gray-50 space-y-2">
          {/* Customer */}
          <button
            onClick={() => setShowCustomerModal(true)}
            className="w-full p-1.5 bg-white border rounded text-xs flex items-center justify-between"
          >
            <span className="text-gray-600">
              {customerInfo.name ? `${customerInfo.name}` : 'Customer'}
            </span>
            <span className="text-gray-400">+</span>
          </button>

          {/* Totals */}
          <div className="text-sm">
            <div className="flex justify-between text-gray-500">
              <span>Subtotal</span>
              <span>{formatPKR(subtotal)}</span>
            </div>
            {totalDiscount > 0 && (
              <div className="flex justify-between text-green-600 text-xs">
                <span>Discount</span>
                <span>-{formatPKR(totalDiscount)}</span>
              </div>
            )}
            <div className="flex justify-between font-bold text-lg border-t pt-1">
              <span>Total</span>
              <span className="text-blue-600">{formatPKR(cartTotal)}</span>
            </div>
          </div>

          {/* Payment Methods */}
          <div className="grid grid-cols-4 gap-1">
            {(['cash', 'card', 'jazzcash', 'easypaisa'] as const).map((method) => (
              <button
                key={method}
                onClick={() => setPaymentMethod(method)}
                className={`py-1 rounded text-xs font-medium ${
                  paymentMethod === method
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-200 text-gray-700'
                }`}
              >
                {method === 'jazzcash' ? 'JC' : method === 'easypaisa' ? 'EP' : method}
              </button>
            ))}
          </div>

          {/* Pay Button */}
          <button
            onClick={openPaymentModal}
            disabled={cartItems.length === 0 || processing}
            className="w-full bg-green-600 text-white py-2 rounded font-bold text-sm disabled:opacity-50"
          >
            {processing ? '...' : `PAY ${formatPKR(cartTotal)}`}
          </button>

          {cartItems.length > 0 && (
            <button
              onClick={clearCart}
              className="w-full text-gray-500 text-xs hover:text-red-600"
            >
              Clear Cart
            </button>
          )}
        </div>
      </div>

      {/* Payment Modal */}
      {showPaymentModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-4 w-full max-w-sm">
            <h3 className="font-bold mb-3 text-lg">Payment</h3>
            
            {/* Total Amount */}
            <div className="bg-blue-50 rounded-lg p-3 mb-4 text-center">
              <div className="text-sm text-gray-600">Total Amount</div>
              <div className="text-2xl font-bold text-blue-600">{formatPKR(cartTotal)}</div>
            </div>

            {/* Amount Received Input */}
            <div className="mb-4">
              <label className="block text-sm font-medium mb-1">Amount Received</label>
              <input
                ref={paymentInputRef}
                type="text"
                inputMode="numeric"
                placeholder="Enter amount"
                value={amountReceived}
                onChange={(e) => handleAmountReceivedChange(e.target.value)}
                className="w-full border rounded-lg px-3 py-2 text-lg font-bold text-center"
              />
            </div>

            {/* Quick Amount Buttons */}
            <div className="grid grid-cols-3 gap-2 mb-4">
              {quickAmounts.map((amount) => (
                <button
                  key={amount}
                  onClick={() => handleQuickAmount(amount)}
                  className="py-2 bg-gray-100 hover:bg-gray-200 rounded text-sm font-medium"
                >
                  +{formatPKR(amount)}
                </button>
              ))}
            </div>

            {/* Quick exact buttons */}
            <div className="flex gap-2 mb-4">
              <button
                onClick={() => {
                  setAmountReceivedNum(Math.ceil(cartTotal / 100) * 100);
                  setAmountReceived((Math.ceil(cartTotal / 100) * 100).toString());
                }}
                className="flex-1 py-2 bg-gray-100 hover:bg-gray-200 rounded text-sm font-medium"
              >
                Exact
              </button>
              <button
                onClick={() => {
                  const nextAmount = Math.ceil(cartTotal / 100) * 100 + 100;
                  setAmountReceivedNum(nextAmount);
                  setAmountReceived(nextAmount.toString());
                }}
                className="flex-1 py-2 bg-gray-100 hover:bg-gray-200 rounded text-sm font-medium"
              >
                +100
              </button>
              <button
                onClick={() => {
                  setAmountReceivedNum(0);
                  setAmountReceived('');
                }}
                className="flex-1 py-2 bg-red-100 hover:bg-red-200 rounded text-sm font-medium text-red-600"
              >
                Clear
              </button>
            </div>

            {/* Change Calculation */}
            {amountReceivedNum > 0 && (
              <div className={`rounded-lg p-3 mb-4 text-center ${
                isExactAmount ? 'bg-green-50' : isInsufficientAmount ? 'bg-red-50' : 'bg-yellow-50'
              }`}>
                <div className="text-sm text-gray-600">
                  {isExactAmount ? 'Exact Amount!' : isInsufficientAmount ? 'Insufficient Amount' : 'Change Due'}
                </div>
                <div className={`text-2xl font-bold ${
                  isExactAmount ? 'text-green-600' : isInsufficientAmount ? 'text-red-600' : 'text-yellow-600'
                }`}>
                  {formatPKR(change)}
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex gap-2">
              <button
                onClick={() => {
                  setShowPaymentModal(false);
                  setAmountReceived('');
                  setAmountReceivedNum(0);
                }}
                className="flex-1 py-2 border rounded-lg text-sm"
              >
                Cancel
              </button>
              <button
                onClick={handlePaymentConfirm}
                disabled={amountReceivedNum < cartTotal || processing}
                className={`flex-1 py-2 rounded-lg text-sm font-bold ${
                  amountReceivedNum >= cartTotal
                    ? 'bg-green-600 text-white hover:bg-green-700'
                    : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                }`}
              >
                {processing ? 'Processing...' : 'Complete Payment'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Customer Modal */}
      {showCustomerModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-4 w-full max-w-xs">
            <h3 className="font-bold mb-3">Customer Info</h3>
            <input
              type="text"
              placeholder="Name"
              value={customerInfo.name}
              onChange={(e) => setCustomerInfo({ ...customerInfo, name: e.target.value })}
              className="w-full border rounded px-2 py-1.5 text-sm mb-2"
            />
            <input
              type="text"
              placeholder="Phone"
              value={customerInfo.phone}
              onChange={(e) => setCustomerInfo({ ...customerInfo, phone: e.target.value })}
              className="w-full border rounded px-2 py-1.5 text-sm mb-3"
            />
            <div className="flex gap-2">
              <button
                onClick={() => setShowCustomerModal(false)}
                className="flex-1 py-1.5 border rounded text-sm"
              >
                Cancel
              </button>
              <button
                onClick={() => setShowCustomerModal(false)}
                className="flex-1 py-1.5 bg-blue-600 text-white rounded text-sm"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Refund Modal */}
      {showRefundModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-4 w-full max-w-sm">
            <h3 className="font-bold mb-3 text-red-600">Process Refund</h3>
            
            {!refundSale ? (
              <>
                <div className="mb-3">
                  <label className="block text-sm font-medium mb-1">Invoice Number</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Enter invoice number"
                      value={refundInvoice}
                      onChange={(e) => setRefundInvoice(e.target.value)}
                      className="flex-1 border rounded px-2 py-1.5 text-sm"
                    />
                    <button
                      onClick={handleRefundLookup}
                      disabled={refundLoading}
                      className="px-3 py-1.5 bg-blue-600 text-white rounded text-sm disabled:opacity-50"
                    >
                      {refundLoading ? '...' : 'Find'}
                    </button>
                  </div>
                </div>
                <div className="flex justify-end">
                  <button
                    onClick={() => setShowRefundModal(false)}
                    className="px-4 py-1.5 border rounded text-sm"
                  >
                    Cancel
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="bg-gray-100 rounded p-2 mb-3">
                  <div className="text-sm font-bold">{refundSale.invoiceNumber}</div>
                  <div className="text-sm">Amount: <span className="font-bold text-red-600">{formatPKR(refundSale.totalAmount)}</span></div>
                  <div className="text-xs text-gray-500">{new Date(refundSale.createdAt).toLocaleString()}</div>
                </div>
                
                <div className="mb-3">
                  <label className="block text-sm font-medium mb-1">Refund Reason *</label>
                  <textarea
                    placeholder="Enter reason for refund..."
                    value={refundReason}
                    onChange={(e) => setRefundReason(e.target.value)}
                    className="w-full border rounded px-2 py-1.5 text-sm"
                    rows={2}
                  />
                </div>
                
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      setRefundSale(null);
                      setRefundInvoice('');
                      setRefundReason('');
                    }}
                    className="flex-1 py-1.5 border rounded text-sm"
                  >
                    Back
                  </button>
                  <button
                    onClick={handleRefund}
                    disabled={!refundReason.trim() || refundLoading}
                    className="flex-1 py-1.5 bg-red-600 text-white rounded text-sm disabled:opacity-50"
                  >
                    {refundLoading ? 'Processing...' : 'Process Refund'}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default POSPage;
