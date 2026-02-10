import { syncApi } from './api';
import { offlineStorage } from '../db';
import { useNetworkStore, useOfflineQueueStore } from '../stores';

// Sync service for offline-first functionality
class SyncService {
  private syncInterval: number | null = null;
  private readonly SYNC_INTERVAL = 30000; // 30 seconds

  constructor() {
    // Listen for online/offline events
    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => this.handleOnline());
      window.addEventListener('offline', () => this.handleOffline());
    }
  }

  start() {
    // Start periodic sync
    this.syncInterval = window.setInterval(() => {
      this.syncPendingSales();
    }, this.SYNC_INTERVAL);

    // Try initial sync
    if (navigator.onLine) {
      this.syncPendingSales();
    }
  }

  stop() {
    if (this.syncInterval) {
      clearInterval(this.syncInterval);
      this.syncInterval = null;
    }
  }

  private handleOnline() {
    console.log('Network online - starting sync...');
    useNetworkStore.getState().setOnline(true);
    this.syncPendingSales();
  }

  private handleOffline() {
    console.log('Network offline - switching to offline mode');
    useNetworkStore.getState().setOnline(false);
  }

  async syncPendingSales() {
    const networkStore = useNetworkStore.getState();
    const queueStore = useOfflineQueueStore.getState();

    if (!networkStore.status.isOnline) {
      console.log('Cannot sync - offline mode');
      return;
    }

    if (networkStore.status.isSyncing) {
      console.log('Sync already in progress');
      return;
    }

    const pendingSales = await offlineStorage.getPendingSales();
    
    if (pendingSales.length === 0) {
      console.log('No pending sales to sync');
      return;
    }

    console.log(`Syncing ${pendingSales.length} pending sales...`);
    
    networkStore.setSyncing(true);

    try {
      const salesToSync = pendingSales.map((sale) => ({
        offlineId: sale.offlineId,
        sale: {
          counterId: sale.counterId,
          items: sale.cartItems.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            discountPercent: item.discountPercent,
            taxRate: item.taxRate,
          })),
          discountPercent: sale.discountPercent,
          taxPercent: 0,
          paymentMethod: sale.paymentMethod,
          customerName: sale.customerName,
          customerPhone: sale.customerPhone,
          notes: sale.notes,
          idempotencyKey: sale.offlineId,
        },
      }));

      const result = await syncApi.syncSales(salesToSync);

      console.log('Sync result:', result);

      // Mark synced sales
      for (const detail of result.data.details) {
        if (detail.status === 'synced') {
          const sale = pendingSales.find((s) => s.offlineId === detail.offlineId);
          if (sale) {
            await offlineStorage.markSaleSynced(sale.id);
            queueStore.removePendingSale(sale.id);
          }
        } else if (detail.status === 'failed') {
          const sale = pendingSales.find((s) => s.offlineId === detail.offlineId);
          if (sale) {
            await offlineStorage.incrementRetryCount(sale.id);
          }
        } else if (detail.status === 'conflict') {
          const sale = pendingSales.find((s) => s.offlineId === detail.offlineId);
          if (sale) {
            await offlineStorage.markSaleConflict(sale.id);
          }
        }
      }

      networkStore.updateLastSync();
      networkStore.setSyncing(false);

      console.log('Sync completed successfully');
    } catch (error) {
      console.error('Sync failed:', error);
      networkStore.setSyncing(false);
    }
  }

  async saveOfflineSale(saleData: any): Promise<string> {
    const offlineId = crypto.randomUUID();
    
    // Save to IndexedDB
    await offlineStorage.saveOfflineSale({
      offlineId,
      cartItems: saleData.cartItems,
      subtotal: saleData.subtotal,
      discountAmount: saleData.discountAmount,
      discountPercent: saleData.discountPercent,
      taxAmount: saleData.taxAmount,
      totalAmount: saleData.totalAmount,
      paymentMethod: saleData.paymentMethod,
      customerName: saleData.customerName,
      customerPhone: saleData.customerPhone,
      notes: saleData.notes,
      counterId: saleData.counterId,
      status: 'pending',
      retryCount: 0,
    });

    // Add to queue
    useOfflineQueueStore.getState().addPendingSale({
      offlineId,
      cartItems: saleData.cartItems,
      subtotal: saleData.subtotal,
      discountAmount: saleData.discountAmount,
      discountPercent: saleData.discountPercent,
      taxAmount: saleData.taxAmount,
      totalAmount: saleData.totalAmount,
      paymentMethod: saleData.paymentMethod,
      customerName: saleData.customerName,
      customerPhone: saleData.customerPhone,
      notes: saleData.notes,
      counterId: saleData.counterId,
      status: 'pending',
      retryCount: 0,
    });

    return offlineId;
  }
}

export const syncService = new SyncService();
