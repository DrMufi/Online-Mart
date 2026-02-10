import { Injectable, NotFoundException, ConflictException, Inject, forwardRef } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Sale, SaleStatus, SyncStatus, PaymentMethod } from './entities/sale.entity';
import { SaleItem } from './entities/sale-item.entity';
import { Inventory } from '../inventory/entities/inventory.entity';
import { CreateSaleDto } from './dto/create-sale.dto';
import { RefundSaleDto } from './dto/refund-sale.dto';
import { ProductsService } from '../products/products.service';
import { InventoryService } from '../inventory/inventory.service';
import { UserActivityService } from '../users/user-activity.service';
import { ActivityType } from '../users/entities/user-activity-log.entity';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class SalesService {
  constructor(
    @InjectRepository(Sale)
    private readonly salesRepository: Repository<Sale>,
    @InjectRepository(SaleItem)
    private readonly saleItemsRepository: Repository<SaleItem>,
    @InjectRepository(Inventory)
    private readonly inventoryRepository: Repository<Inventory>,
    private readonly dataSource: DataSource,
    private readonly productsService: ProductsService,
    @Inject(forwardRef(() => InventoryService))
    private readonly inventoryService: InventoryService,
    private readonly userActivityService: UserActivityService,
  ) {}

  async create(createSaleDto: CreateSaleDto, userId: string): Promise<Sale> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // Check for duplicate idempotency key
      if (createSaleDto.idempotencyKey) {
        const existingSale = await this.salesRepository.findOne({
          where: { idempotencyKey: createSaleDto.idempotencyKey },
        });

        if (existingSale) {
          // Return existing sale if idempotency key matches
          return existingSale;
        }
      }

      // Generate invoice number
      const invoiceNumber = await this.generateInvoiceNumber();

      // Get product details
      const productIds = createSaleDto.items.map((item) => item.productId);
      const products = await this.productsService.findByIds(productIds);
      const productMap = new Map(products.map((p) => [p.id, p]));

      // Calculate totals and create sale items
      const saleItems: SaleItem[] = [];
      let subtotal = 0;

      for (const item of createSaleDto.items) {
        const product = productMap.get(item.productId);
        if (!product) {
          throw new NotFoundException(`Product ${item.productId} not found`);
        }

        // Check inventory
        const inventory = await this.inventoryService.getProductInventory(item.productId);
        if (inventory < item.quantity) {
          throw new ConflictException(`Insufficient stock for ${product.name}`);
        }

        const itemTotal = item.quantity * item.unitPrice;
        const discountAmount = itemTotal * (item.discountPercent || 0) / 100;
        const taxAmount = (itemTotal - discountAmount) * (item.taxRate || product.taxRate || 0) / 100;
        const netAmount = itemTotal - discountAmount + taxAmount;

        subtotal += itemTotal;

        const saleItem = this.saleItemsRepository.create({
          productId: item.productId,
          productName: product.name,
          productSku: product.sku,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          costPrice: product.costPrice || 0,
          totalPrice: itemTotal,
          discountPercent: item.discountPercent || 0,
          discountAmount,
          taxRate: item.taxRate || product.taxRate || 0,
          taxAmount,
          netAmount,
          inventorySnapshot: inventory,
        });

        saleItems.push(saleItem);
      }

      const discountAmount = subtotal * (createSaleDto.discountPercent || 0) / 100;
      const taxAmount = (subtotal - discountAmount) * (createSaleDto.taxPercent || 0) / 100;
      const totalAmount = subtotal - discountAmount + taxAmount;

      // Create sale
      const sale = this.salesRepository.create({
        invoiceNumber,
        counterId: createSaleDto.counterId || null,
        createdById: userId,
        subtotal,
        discountAmount,
        discountPercent: createSaleDto.discountPercent || 0,
        taxAmount,
        totalAmount,
        paymentMethod: createSaleDto.paymentMethod || PaymentMethod.CASH,
        status: SaleStatus.COMPLETED,
        syncStatus: SyncStatus.SYNCED,
        idempotencyKey: createSaleDto.idempotencyKey || uuidv4(),
        notes: createSaleDto.notes,
        customerName: createSaleDto.customerName,
        customerPhone: createSaleDto.customerPhone,
        paymentDetails: createSaleDto.paymentDetails,
        syncedAt: new Date(),
      });

      await queryRunner.manager.save(sale);

      // Link sale items to sale
      for (const item of saleItems) {
        item.saleId = sale.id;
      }
      await queryRunner.manager.save(saleItems);

      // Deduct inventory
      for (const item of createSaleDto.items) {
        await this.inventoryService.deductStock(
          item.productId,
          item.quantity,
        );
      }

      await queryRunner.commitTransaction();

      // Log sale activity
      await this.userActivityService.createLog(userId, {
        activityType: ActivityType.SALE,
        description: `Created sale ${invoiceNumber} with total Rs. ${totalAmount.toFixed(2)}`,
      });

      return this.findById(sale.id);
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async createOfflineSale(
    createSaleDto: CreateSaleDto,
    userId: string,
    offlineId: string,
  ): Promise<Sale> {
    // Same as create but with offline ID
    const sale = await this.create(createSaleDto, userId);
    
    await this.salesRepository.update(sale.id, {
      offlineId,
      syncStatus: SyncStatus.PENDING,
      syncedAt: null,
    });

    return this.findById(sale.id);
  }

  async findAll(
    startDate?: Date,
    endDate?: Date,
    counterId?: string,
    status?: SaleStatus,
  ): Promise<Sale[]> {
    const query = this.salesRepository
      .createQueryBuilder('sale')
      .leftJoinAndSelect('sale.items', 'items')
      .leftJoinAndSelect('sale.createdBy', 'createdBy')
      .leftJoinAndSelect('sale.counter', 'counter');

    if (startDate && endDate) {
      query.andWhere('sale.createdAt BETWEEN :startDate AND :endDate', {
        startDate,
        endDate,
      });
    }

    if (counterId) {
      query.andWhere('sale.counterId = :counterId', { counterId });
    }

    if (status) {
      query.andWhere('sale.status = :status', { status });
    }

    query.orderBy('sale.createdAt', 'DESC');

    return query.getMany();
  }

  async findById(id: string): Promise<Sale | null> {
    return this.salesRepository.findOne({
      where: { id },
      relations: ['items', 'createdBy', 'counter'],
    });
  }

  async findByInvoice(invoiceNumber: string): Promise<Sale | null> {
    return this.salesRepository.findOne({
      where: { invoiceNumber },
      relations: ['items', 'createdBy', 'counter'],
    });
  }

  async findByOfflineId(offlineId: string): Promise<Sale | null> {
    return this.salesRepository.findOne({
      where: { offlineId },
    });
  }

  async refund(saleId: string, refundDto: RefundSaleDto, userId: string): Promise<Sale> {
    const sale = await this.findById(saleId);

    if (!sale) {
      throw new NotFoundException('Sale not found');
    }

    if (sale.status === SaleStatus.REFUNDED) {
      throw new ConflictException('Sale already refunded');
    }

    if (sale.status === SaleStatus.CANCELLED) {
      throw new ConflictException('Cannot refund cancelled sale');
    }

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // Update original sale
      await queryRunner.manager.update(Sale, saleId, {
        status: SaleStatus.REFUNDED,
        notes: `Refunded: ${refundDto.reason}`,
      });

      // Restore inventory using the same transaction
      for (const item of sale.items) {
        // Find first available inventory record
        let inventory = await queryRunner.manager.findOne(Inventory, {
          where: { productId: item.productId },
          order: { createdAt: 'ASC' },
        });

        if (!inventory) {
          inventory = queryRunner.manager.create(Inventory, {
            productId: item.productId,
            quantity: 0,
          });
        }

        inventory.quantity += item.quantity;
        await queryRunner.manager.save(inventory);
      }

      await queryRunner.commitTransaction();

      // Log refund activity
      await this.userActivityService.createLog(userId, {
        activityType: ActivityType.REFUND,
        description: `Refunded sale ${sale.invoiceNumber} - Rs. ${sale.totalAmount.toFixed(2)} - Reason: ${refundDto.reason}`,
      });

      return this.findById(saleId);
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async getPendingSyncSales(): Promise<Sale[]> {
    return this.salesRepository.find({
      where: { syncStatus: SyncStatus.PENDING },
      relations: ['items'],
    });
  }

  async markAsSynced(saleId: string): Promise<void> {
    await this.salesRepository.update(saleId, {
      syncStatus: SyncStatus.SYNCED,
      syncedAt: new Date(),
    });
  }

  async getTodaySales(userId?: string): Promise<any> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const query = this.salesRepository
      .createQueryBuilder('sale')
      .select('COUNT(*)', 'count')
      .addSelect('COALESCE(SUM(sale.totalAmount), 0)', 'total')
      .where('sale.createdAt >= :today', { today })
      .andWhere('sale.status = :status', { status: SaleStatus.COMPLETED });

    if (userId) {
      query.andWhere('sale.createdById = :userId', { userId });
    }

    return query.getRawOne();
  }

  async cleanupOldReceipts(daysOld: number = 7): Promise<number> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysOld);

    // Delete old sales that are not refunded (refunds allowed within 7 days)
    const result = await this.salesRepository
      .createQueryBuilder('sale')
      .delete()
      .from(Sale)
      .where('createdAt < :cutoffDate', { cutoffDate })
      .andWhere('status = :status', { status: SaleStatus.COMPLETED })
      .execute();

    return result.affected || 0;
  }

  private async generateInvoiceNumber(): Promise<string> {
    const today = new Date();
    const dateStr = today.toISOString().slice(0, 10).replace(/-/g, '');
    
    const lastSale = await this.salesRepository
      .createQueryBuilder('sale')
      .where('DATE(sale.createdAt) = CURRENT_DATE', {})
      .orderBy('sale.createdAt', 'DESC')
      .getOne();

    const sequence = lastSale ? parseInt(lastSale.invoiceNumber.slice(-4)) + 1 : 1;
    const sequenceStr = sequence.toString().padStart(4, '0');

    return `INV${dateStr}${sequenceStr}`;
  }
}
