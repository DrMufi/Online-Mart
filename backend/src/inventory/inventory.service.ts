import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Inventory } from './entities/inventory.entity';
import { Product } from '../products/entities/product.entity';
import { UpdateInventoryDto } from './dto/update-inventory.dto';
import { StockAdjustmentDto } from './dto/stock-adjustment.dto';

@Injectable()
export class InventoryService {
  constructor(
    @InjectRepository(Inventory)
    private readonly inventoryRepository: Repository<Inventory>,
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    private readonly dataSource: DataSource,
  ) {}

  async findAll(productId?: string): Promise<Inventory[]> {
    const query = this.inventoryRepository
      .createQueryBuilder('inventory')
      .leftJoinAndSelect('inventory.product', 'product')
      .where('inventory.quantity > 0');

    if (productId) {
      query.andWhere('inventory.productId = :productId', { productId });
    }

    return query.getMany();
  }

  async getProductInventory(productId: string): Promise<number> {
    const result = await this.inventoryRepository
      .createQueryBuilder('inventory')
      .select('COALESCE(SUM(inventory.quantity), 0)', 'total')
      .where('inventory.productId = :productId', { productId })
      .getRawOne();

    return parseInt(result.total) || 0;
  }

  async findById(id: string): Promise<Inventory | null> {
    return this.inventoryRepository.findOne({
      where: { id },
      relations: ['product'],
    });
  }

  async update(id: string, updateInventoryDto: UpdateInventoryDto): Promise<Inventory> {
    const inventory = await this.findById(id);

    if (!inventory) {
      throw new NotFoundException('Inventory record not found');
    }

    Object.assign(inventory, updateInventoryDto);
    return this.inventoryRepository.save(inventory);
  }

  async adjustStock(
    productId: string,
    adjustmentDto: StockAdjustmentDto,
    manager?: any,
  ): Promise<Inventory> {
    const queryRunner = manager || this.dataSource.createQueryRunner();
    
    if (!manager) {
      await queryRunner.connect();
      await queryRunner.startTransaction();
    }

    try {
      // Find existing inventory or create new
      let inventory = await queryRunner.manager.findOne(Inventory, {
        where: {
          productId,
          batchNumber: adjustmentDto.batchNumber || null,
        },
      });

      if (!inventory) {
        inventory = queryRunner.manager.create(Inventory, {
          productId,
          batchNumber: adjustmentDto.batchNumber,
          expiryDate: adjustmentDto.expiryDate,
          location: adjustmentDto.location,
          quantity: 0,
        });
      }

      const newQuantity = inventory.quantity + adjustmentDto.quantity;
      
      if (newQuantity < 0) {
        throw new ConflictException('Insufficient stock for adjustment');
      }

      inventory.quantity = newQuantity;
      inventory.batchNumber = adjustmentDto.batchNumber || inventory.batchNumber;
      inventory.expiryDate = adjustmentDto.expiryDate || inventory.expiryDate;
      inventory.location = adjustmentDto.location || inventory.location;

      await queryRunner.manager.save(inventory);

      if (!manager) {
        await queryRunner.commitTransaction();
      }

      return this.findById(inventory.id);
    } catch (error) {
      if (!manager) {
        await queryRunner.rollbackTransaction();
      }
      throw error;
    } finally {
      if (!manager) {
        await queryRunner.release();
      }
    }
  }

  async deductStock(
    productId: string,
    quantity: number,
    manager?: any,
  ): Promise<void> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // Get available inventory records
      const inventories = await queryRunner.manager.find(Inventory, {
        where: { productId },
        order: { createdAt: 'ASC' },
      });

      let remainingQuantity = quantity;

      for (const inventory of inventories) {
        if (remainingQuantity <= 0) break;

        const available = inventory.quantity - inventory.reservedQuantity;
        
        if (available <= 0) continue;

        const deduct = Math.min(available, remainingQuantity);
        inventory.quantity -= deduct;
        remainingQuantity -= deduct;

        await queryRunner.manager.save(inventory);
      }

      if (remainingQuantity > 0) {
        throw new ConflictException('Insufficient stock');
      }

      await queryRunner.commitTransaction();
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async addStock(
    productId: string,
    quantity: number,
    manager?: any,
  ): Promise<void> {
    const queryRunner = manager || this.dataSource.createQueryRunner();
    
    if (!manager) {
      await queryRunner.connect();
      await queryRunner.startTransaction();
    }

    try {
      // Find first available inventory record
      let inventory = await queryRunner.manager.findOne(Inventory, {
        where: { productId },
        order: { createdAt: 'ASC' },
      });

      if (!inventory) {
        inventory = queryRunner.manager.create(Inventory, {
          productId,
          quantity: 0,
        });
      }

      inventory.quantity += quantity;
      await queryRunner.manager.save(inventory);

      if (!manager) {
        await queryRunner.commitTransaction();
      }
    } catch (error) {
      if (!manager) {
        await queryRunner.rollbackTransaction();
      }
      throw error;
    } finally {
      if (!manager) {
        await queryRunner.release();
      }
    }
  }

  async getLowStockProducts(): Promise<any[]> {
    const products = await this.inventoryRepository
      .createQueryBuilder('inventory')
      .leftJoinAndSelect('inventory.product', 'product')
      .select([
        'product.id',
        'product.name',
        'product.sku',
        'product.reorderLevel',
        'product.reorderQuantity',
        'SUM(inventory.quantity) as totalStock',
      ])
      .groupBy('product.id')
      .having('COALESCE(SUM(inventory.quantity), 0) <= product.reorderLevel')
      .getRawMany();

    return products.map((p) => ({
      ...p,
      totalStock: parseInt(p.totalStock) || 0,
    }));
  }

  async getTotalInventoryValue(): Promise<{ totalValue: number; totalItems: number }> {
    const result = await this.inventoryRepository
      .createQueryBuilder('inventory')
      .leftJoin('inventory.product', 'product')
      .select('SUM(inventory.quantity * COALESCE(product.costPrice, 0))', 'totalValue')
      .addSelect('SUM(inventory.quantity)', 'totalItems')
      .where('inventory.quantity > 0')
      .getRawOne();

    return {
      totalValue: parseFloat(result.totalValue) || 0,
      totalItems: parseInt(result.totalItems) || 0,
    };
  }

  async updateProductPrice(
    productId: string,
    data: { costPrice?: number; sellingPrice?: number; reason?: string },
  ): Promise<Product> {
    const product = await this.productRepository.findOne({ where: { id: productId } });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    if (data.costPrice !== undefined) {
      product.costPrice = data.costPrice;
    }

    if (data.sellingPrice !== undefined) {
      product.sellingPrice = data.sellingPrice;
    }

    return this.productRepository.save(product);
  }
}
