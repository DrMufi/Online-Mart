import axios, { AxiosInstance, AxiosError } from 'axios';
import { useAuthStore } from '../stores';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api/v1';

// Create axios instance
const api: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor
api.interceptors.request.use(
  (config) => {
    const authStore = useAuthStore.getState();
    if (authStore.accessToken) {
      config.headers.Authorization = `Bearer ${authStore.accessToken}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor
api.interceptors.response.use(
  (response) => response.data,
  async (error: AxiosError) => {
    const originalRequest = error.config as any;
    
    // Handle 401 errors (unauthorized) - try to refresh token
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      
      try {
        const authStore = useAuthStore.getState();
        const refreshToken = authStore.refreshToken;
        
        if (refreshToken) {
          const response = await axios.post(`${API_BASE_URL}/auth/refresh`, {
            refreshToken,
          });
          
          const { accessToken, refreshToken: newRefreshToken } = response.data.data;
          
          authStore.setAuth(authStore.user!, accessToken, newRefreshToken);
          
          originalRequest.headers.Authorization = `Bearer ${accessToken}`;
          return api(originalRequest);
        }
      } catch (refreshError) {
        useAuthStore.getState().logout();
        window.location.href = '/login';
      }
    }
    
    return Promise.reject(error);
  }
);

// API methods
export const authApi = {
  login: (username: string, password: string) =>
    api.post('/auth/login', { username, password }),
  
  register: (data: any) =>
    api.post('/auth/register', data),
  
  refreshToken: (refreshToken: string) =>
    api.post('/auth/refresh', { refreshToken }),
  
  logout: () =>
    api.post('/auth/logout'),
  
  getProfile: () =>
    api.get('/auth/profile'),
};

export const productsApi = {
  getAll: (search?: string, category?: string) =>
    api.get('/products', { params: { search, category } }),
  
  getById: (id: string) =>
    api.get(`/products/${id}`),
  
  getByBarcode: (barcode: string) =>
    api.get(`/products/barcode/${barcode}`),
  
  getCategories: () =>
    api.get('/products/categories'),
  
  getLowStock: () =>
    api.get('/products/low-stock'),
  
  create: (data: any) =>
    api.post('/products', data),
  
  update: (id: string, data: any) =>
    api.patch(`/products/${id}`, data),
  
  delete: (id: string) =>
    api.delete(`/products/${id}`),
};

export const posApi = {
  searchProducts: (query: string) =>
    api.get('/pos/products/search', { params: { q: query } }),
  
  getProductByBarcode: (barcode: string) =>
    api.get(`/pos/products/barcode/${barcode}`),
  
  getProductInventory: (productId: string) =>
    api.get(`/pos/products/${productId}/inventory`),
  
  calculateTotals: (items: any[]) =>
    api.post('/pos/calculate-totals', items),
  
  processSale: (data: any, offline?: boolean) =>
    api.post('/pos/process-sale', data, { params: { offline } }),
  
  processOfflineSale: (data: any, offlineId: string) =>
    api.post('/pos/process-offline-sale', data, { params: { offlineId } }),
};

export const salesApi = {
  getAll: (params?: any) =>
    api.get('/sales', { params }),
  
  getById: (id: string) =>
    api.get(`/sales/${id}`),
  
  getByInvoice: (invoiceNumber: string) =>
    api.get(`/sales/invoice/${invoiceNumber}`),
  
  getTodaySales: () =>
    api.get('/sales/today'),
  
  getPendingSync: () =>
    api.get('/sales/pending-sync'),
  
  refund: (id: string, data: any) =>
    api.post(`/sales/${id}/refund`, data),
};

export const inventoryApi = {
  getAll: (productId?: string) =>
    api.get('/inventory', { params: { productId } }),
  
  getById: (id: string) =>
    api.get(`/inventory/${id}`),
  
  getProductInventory: (productId: string) =>
    api.get(`/inventory/product/${productId}`),
  
  getLowStock: () =>
    api.get('/inventory/low-stock'),
  
  getTotalValue: () =>
    api.get('/inventory/value'),
  
  update: (id: string, data: any) =>
    api.post(`/inventory/${id}`, data),
  
  adjustStock: (productId: string, data: any) =>
    api.post(`/inventory/adjust/${productId}`, data),
  
  updatePrice: (productId: string, data: { costPrice?: number; sellingPrice?: number; reason?: string }) =>
    api.post(`/inventory/price/${productId}`, data),
};

export const purchasesApi = {
  getSuppliers: () =>
    api.get('/purchases/suppliers'),
  
  createSupplier: (data: any) =>
    api.post('/purchases/suppliers', data),
  
  updateSupplier: (id: string, data: any) =>
    api.post(`/purchases/suppliers/${id}`, data),
  
  getAll: (params?: any) =>
    api.get('/purchases', { params }),
  
  getById: (id: string) =>
    api.get(`/purchases/${id}`),
  
  create: (data: any) =>
    api.post('/purchases', data),
};

export const reportsApi = {
  getDashboard: () =>
    api.get('/reports/dashboard'),
  
  getDaily: (date?: string) =>
    api.get('/reports/daily', { params: { date } }),
  
  getMonthly: (year: number, month: number) =>
    api.get('/reports/monthly', { params: { year, month } }),
  
  getTopSelling: (startDate: string, endDate: string, limit?: number) =>
    api.get('/reports/top-selling', { params: { startDate, endDate, limit } }),
  
  getProfit: (startDate: string, endDate: string) =>
    api.get('/reports/profit', { params: { startDate, endDate } }),
};

export const syncApi = {
  syncSales: (sales: any[]) =>
    api.post('/sync/sales', sales),
  
  getStatus: () =>
    api.get('/sync/status'),
  
  getConflicts: () =>
    api.get('/sync/conflicts'),
  
  resolveConflict: (id: string, data: any) =>
    api.post(`/sync/conflicts/${id}/resolve`, data),
};

export const countersApi = {
  getAll: () =>
    api.get('/counters'),
  
  getActive: () =>
    api.get('/counters/active'),
  
  getById: (id: string) =>
    api.get(`/counters/${id}`),
  
  create: (data: any) =>
    api.post('/counters', data),
  
  update: (id: string, data: any) =>
    api.post(`/counters/${id}`, data),
  
  assignUser: (id: string) =>
    api.post(`/counters/${id}/assign`),
  
  release: (id: string) =>
    api.post(`/counters/${id}/release`),
  
  updateCash: (id: string, amount: number) =>
    api.post(`/counters/${id}/cash`, { amount }),
  
  deactivate: (id: string) =>
    api.post(`/counters/${id}/deactivate`),
};

export const usersApi = {
  getAll: () =>
    api.get('/users'),
  
  getById: (id: string) =>
    api.get(`/users/${id}`),
  
  create: (data: any) =>
    api.post('/users', data),
  
  update: (id: string, data: any) =>
    api.patch(`/users/${id}`, data),
  
  deactivate: (id: string) =>
    api.delete(`/users/${id}`),
  
  delete: (id: string) =>
    api.delete(`/users/${id}`),
};

export const userActivityApi = {
  getAll: (params?: { userId?: string; activityType?: string; startDate?: string; endDate?: string; limit?: number; offset?: number }) =>
    api.get('/user-activity', { params }),
  
  getRecent: (limit?: number) =>
    api.get('/user-activity/recent', { params: { limit } }),
  
  getByUserId: (userId: string, limit?: number, offset?: number) =>
    api.get(`/user-activity/user/${userId}`, { params: { limit, offset } }),
  
  getStats: (startDate?: string, endDate?: string) =>
    api.get('/user-activity/stats', { params: { startDate, endDate } }),
  
  createLog: (data: any) =>
    api.post('/user-activity', data),
};

export const cashDrawerApi = {
  open: (data: { openingBalance: number; notes?: string }) =>
    api.post('/cash-drawer/open', data),
  
  close: (data: { closingBalance: number; notes?: string; managerId?: string; managerPin?: string }) =>
    api.post('/cash-drawer/close', data),
  
  getSession: () =>
    api.get('/cash-drawer/session'),
  
  getBalance: () =>
    api.get('/cash-drawer/balance'),
  
  withdraw: (data: { amount: number; reason: string }) =>
    api.post('/cash-drawer/withdraw', data),
  
  deposit: (data: { amount: number; description?: string }) =>
    api.post('/cash-drawer/deposit', data),
  
  getTransactions: (params?: { startDate?: string; endDate?: string; limit?: number }) =>
    api.get('/cash-drawer/transactions', { params }),
  
  getHistory: (params?: { limit?: number }) =>
    api.get('/cash-drawer/history', { params }),
  
  trigger: () =>
    api.post('/cash-drawer/trigger'),
  
  verifyClose: (data: { managerId: string; managerPin: string; approved: boolean; notes?: string }) =>
    api.post('/cash-drawer/verify-close', data),
};

export const hardwareApi = {
  getStatus: () =>
    api.get('/hardware/status'),
  
  getDevices: () =>
    api.get('/hardware/devices'),
  
  getSummary: () =>
    api.get('/hardware/summary'),
  
  testPrinter: () =>
    api.post('/hardware/test/printer'),
  
  testScanner: () =>
    api.post('/hardware/test/scanner'),
  
  testDrawer: () =>
    api.post('/hardware/test/drawer'),
};

export default api;
