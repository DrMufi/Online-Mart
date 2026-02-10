import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { CartItem, OfflineSale } from '../db';

// Types
interface User {
  id: string;
  username: string;
  email: string;
  fullName: string;
  role: 'admin' | 'manager' | 'cashier';
}

interface Counter {
  id: string;
  name: string;
}

interface NetworkStatus {
  isOnline: boolean;
  isSyncing: boolean;
  lastSyncTime: Date | null;
}

interface POSState {
  // Cart
  cartItems: CartItem[];
  addToCart: (item: Omit<CartItem, 'id' | 'addedAt'>) => void;
  updateCartItem: (id: string, updates: Partial<CartItem>) => void;
  removeFromCart: (id: string) => void;
  clearCart: () => void;
  getCartTotal: () => number;
  
  // Selected counter
  selectedCounter: Counter | null;
  setSelectedCounter: (counter: Counter | null) => void;
  
  // Discount
  discountPercent: number;
  setDiscountPercent: (percent: number) => void;
  
  // Payment
  paymentMethod: 'cash' | 'card' | 'jazzcash' | 'easypaisa';
  setPaymentMethod: (method: 'cash' | 'card' | 'jazzcash' | 'easypaisa') => void;
  
  // Search
  searchQuery: string;
  setSearchQuery: (query: string) => void;
}

interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  setAuth: (user: User, accessToken: string, refreshToken: string) => void;
  logout: () => void;
}

interface NetworkState {
  status: NetworkStatus;
  setOnline: (isOnline: boolean) => void;
  setSyncing: (isSyncing: boolean) => void;
  updateLastSync: () => void;
}

interface OfflineQueueState {
  pendingSales: OfflineSale[];
  addPendingSale: (sale: Omit<OfflineSale, 'id' | 'createdAt'>) => void;
  removePendingSale: (id: string) => void;
  updatePendingSale: (id: string, updates: Partial<OfflineSale>) => void;
  clearPendingSales: () => void;
}

// Cart Store
export const usePOSStore = create<POSState>((set, get) => ({
  cartItems: [],
  selectedCounter: null,
  discountPercent: 0,
  paymentMethod: 'cash',
  searchQuery: '',
  
  addToCart: (item) => {
    const id = crypto.randomUUID();
    const newItem: CartItem = {
      ...item,
      id,
      addedAt: new Date(),
    };
    set((state) => ({
      cartItems: [...state.cartItems, newItem],
    }));
  },
  
  updateCartItem: (id, updates) => {
    set((state) => ({
      cartItems: state.cartItems.map((item) =>
        item.id === id ? { ...item, ...updates } : item
      ),
    }));
  },
  
  removeFromCart: (id) => {
    set((state) => ({
      cartItems: state.cartItems.filter((item) => item.id !== id),
    }));
  },
  
  clearCart: () => {
    set({ cartItems: [], discountPercent: 0 });
  },
  
  getCartTotal: () => {
    const { cartItems, discountPercent } = get();
    const subtotal = cartItems.reduce((sum, item) => {
      const itemTotal = item.quantity * item.unitPrice;
      const discount = itemTotal * (item.discountPercent / 100);
      return sum + (itemTotal - discount);
    }, 0);
    
    const discountAmount = subtotal * (discountPercent / 100);
    return subtotal - discountAmount;
  },
  
  setSelectedCounter: (counter) => set({ selectedCounter: counter }),
  setDiscountPercent: (percent) => set({ discountPercent: percent }),
  setPaymentMethod: (method) => set({ paymentMethod: method }),
  setSearchQuery: (query) => set({ searchQuery: query }),
}));

// Auth Store with persistence
export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,
      
      setAuth: (user, accessToken, refreshToken) => {
        set({
          user,
          accessToken,
          refreshToken,
          isAuthenticated: true,
        });
      },
      
      logout: () => {
        set({
          user: null,
          accessToken: null,
          refreshToken: null,
          isAuthenticated: false,
        });
      },
    }),
    {
      name: 'auth-storage',
    }
  )
);

// Network Status Store
export const useNetworkStore = create<NetworkState>()(
  persist(
    (set) => ({
      status: {
        isOnline: navigator.onLine,
        isSyncing: false,
        lastSyncTime: null,
      },
      
      setOnline: (isOnline) => {
        set((state) => ({
          status: { ...state.status, isOnline },
        }));
      },
      
      setSyncing: (isSyncing) => {
        set((state) => ({
          status: { ...state.status, isSyncing },
        }));
      },
      
      updateLastSync: () => {
        set((state) => ({
          status: { ...state.status, lastSyncTime: new Date() },
        }));
      },
    }),
    {
      name: 'network-storage',
    }
  )
);

// Offline Queue Store
export const useOfflineQueueStore = create<OfflineQueueState>((set, get) => ({
  pendingSales: [],
  
  addPendingSale: (sale) => {
    const id = crypto.randomUUID();
    const newSale: OfflineSale = {
      ...sale,
      id,
      createdAt: new Date(),
    };
    set((state) => ({
      pendingSales: [...state.pendingSales, newSale],
    }));
  },
  
  removePendingSale: (id) => {
    set((state) => ({
      pendingSales: state.pendingSales.filter((sale) => sale.id !== id),
    }));
  },
  
  updatePendingSale: (id, updates) => {
    set((state) => ({
      pendingSales: state.pendingSales.map((sale) =>
        sale.id === id ? { ...sale, ...updates } : sale
      ),
    }));
  },
  
  clearPendingSales: () => {
    set({ pendingSales: [] });
  },
}));
