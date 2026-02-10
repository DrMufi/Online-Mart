import { Injectable, NotFoundException, ConflictException, Inject, forwardRef } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Purchase, PurchaseStatus } from './entities/purchase.entity';
import { PurchaseItem } from './entities/purchase-item.entity';
import { Supplier } from './entities/supplier.entity';
import { CreatePurchaseDto } from './dto/create-purchase.dto';
import { CreateSupplierDto } from './dto/create-supplier.dto';
import { ProductsService } from '../products/products.service';
import { InventoryService } from '../inventory/inventory.service';

@Injectable()
export class PurchasesService {
  constructor(
    @InjectRepository(Purchase)
    private readonly purchasesRepository: Repository<Purchase>,
    @InjectRepository(PurchaseItem)
    private readonly purchaseItemsRepository: Repository<PurchaseItem>,
    @InjectRepository(Supplier)
    private readonly suppliersRepository: Repository<Supplier>,
    private readonly dataSource: DataSource,
    private readonly productsService: ProductsService,
    @Inject(forwardRef(() => InventoryService))
    private readonly inventoryService: InventoryService,
  ) {}

  // Supplier methods
  async createSupplier(createSupplierDto: CreateSupplierDto): Promise<Supplier> {
    const supplier = this.suppliersRepository.create(createSupplierDto);
    return this.suppliersRepository.save(supplier);
  }

  async findAllSuppliers(): Promise<Supplier[]> {
    return this.suppliersRepository.find({
      where: { isActive: true },
      order: { name: 'ASC' },
    });
  }

  async updateSupplier(id: string, updateSupplierDto: Partial<CreateSupplierDto>): Promise<Supplier> {
    const supplier = await this.suppliersRepository.findOne({ where: { id } });
    if (!supplier) {
      throw new NotFoundException('Supplier not found');
    }
    Object.assign(supplier, updateSupplierDto);
    return this.suppliersRepository.save(supplier);
  }

  // Purchase methods
  async createPurchase(createPurchaseDto: CreatePurchaseDto, userId: string): Promise<Purchase> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // Generate invoice number
      const invoiceNumber = await this.generateInvoiceNumber();

      // Get products
      const productIds = createPurchaseDto.items.map((item) => item.productId);
      const products = await this.productsService.findByIds(productIds);
      const productMap = new Map(products.map((p) => [p.id, p]));

      // Calculate totals
      let subtotal = 0;
      const purchaseItems: PurchaseItem[] = [];

      for (const item of createPurchaseDto.items) {
        const product = productMap.get(item.productId);
        if (!product) {
          throw new NotFoundException(`Product ${item.productId} not found`);
        }

        const itemTotal = item.quantity * item.unitCost;
        subtotal += itemTotal;

        const purchaseItem = this.purchaseItemsRepository.create({
          productId: item.productId,
          quantity: item.quantity,
          unitCost: item.unitCost,
          totalCost: itemTotal,
          batchNumber: item.batchNumber,
          expiryDate: item.expiryDate,
        });

        purchaseItems.push(purchaseItem);
      }

      const purchase = this.purchasesRepository.create({
        invoiceNumber,
        supplierId: createPurchaseDto.supplierId,
        createdById: userId,
        subtotal,
        taxAmount: createPurchaseDto.taxAmount || 0,
        totalAmount: subtotal + (createPurchaseDto.taxAmount || 0),
        status: PurchaseStatus.RECEIVED,
        notes: createPurchaseDto.notes,
      });

      await queryRunner.manager.save(purchase);

      // Link items
      for (const item of purchaseItems) {
        item.purchaseId = purchase.id;
      }
      await queryRunner.manager.save(purchaseItems);

      // Add to inventory
      for (const item of createPurchaseDto.items) {
        await this.inventoryService.adjustStock(
          item.productId,
          {
            quantity: item.quantity,
            batchNumber: item.batchNumber,
            expiryDate: item.expiryDate,
          },
          queryRunner.manager,
        );

        // Update product cost price if provided
        if (item.unitCost) {
          await this.productsService.update(item.productId, { costPrice: item.unitCost });
        }
      }

      await queryRunner.commitTransaction();

      return this.findById(purchase.id);
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async findAllPurchases(startDate?: Date, endDate?: Date): Promise<Purchase[]> {
    const query = this.purchasesRepository
      .createQueryBuilder('purchase')
      .leftJoinAndSelect('purchase.items', 'items')
      .leftJoinAndSelect('purchase.supplier', 'supplier')
      .leftJoinAndSelect('purchase.createdBy', 'createdBy');

    if (startDate && endDate) {
      query.andWhere('purchase.createdAt BETWEEN :startDate AND :endDate', {
        startDate,
        endDate,
      });
    }

    query.orderBy('purchase.createdAt', 'DESC');

    return query.getMany();
  }

  async findById(id: string): Promise<Purchase | null> {
    return this.purchasesRepository.findOne({
      where: { id },
      relations: ['items', 'supplier', 'createdBy'],
    });
  }

  private async generateInvoiceNumber(): Promise<string> {
    const today = new Date();
    const dateStr = today.toISOString().slice(0, 10).replace(/-/g, '');
    
    const lastPurchase = await this.purchasesRepository
      .createQueryBuilder('purchase')
      .where('DATE(purchase.createdAt) = CURRENT_DATE', {})
      .orderBy('purchase.createdAt', 'DESC')
      .getOne();

    const sequence = lastPurchase ? parseInt(lastPurchase.invoiceNumber.slice(-4)) + 1 : 1;
    const sequenceStr = sequence.toString().padStart(4, '0');

    return `PUR${dateStr}${sequenceStr}`;
  }
}
