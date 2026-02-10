import { Injectable, NotFoundException, ConflictException, Inject, forwardRef } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like, In } from 'typeorm';
import { Product } from './entities/product.entity';
import { InventoryService } from '../inventory/inventory.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { UserActivityService } from '../users/user-activity.service';
import { ActivityType } from '../users/entities/user-activity-log.entity';

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product)
    private readonly productsRepository: Repository<Product>,
    @Inject(forwardRef(() => InventoryService))
    private readonly inventoryService: InventoryService,
    private readonly userActivityService: UserActivityService,
  ) {}

  async create(createProductDto: CreateProductDto): Promise<Product> {
    // Check for existing SKU or barcode
    const existing = await this.productsRepository.findOne({
      where: [
        { sku: createProductDto.sku },
        { barcode: createProductDto.barcode },
      ],
    });

    if (existing) {
      throw new ConflictException('Product with this SKU or barcode already exists');
    }

    const product = this.productsRepository.create(createProductDto);
    const savedProduct = await this.productsRepository.save(product);

    // Log product creation
    await this.userActivityService.createLog(null, {
      activityType: ActivityType.CREATE,
      description: `Created new product: ${savedProduct.name} (SKU: ${savedProduct.sku})`,
    });

    // If initial stock is provided, create inventory record
    if (createProductDto.initialStock && createProductDto.initialStock > 0) {
      await this.inventoryService.adjustStock(
        savedProduct.id,
        { quantity: createProductDto.initialStock },
      );
    }

    return savedProduct;
  }

  async findAll(search?: string, category?: string): Promise<Product[]> {
    const query = this.productsRepository.createQueryBuilder('product');

    if (search) {
      query.andWhere(
        '(product.name ILIKE :search OR product.sku ILIKE :search OR product.barcode ILIKE :search)',
        { search: `%${search}%` },
      );
    }

    if (category) {
      query.andWhere('product.category = :category', { category });
    }

    query.andWhere('product.isActive = true');
    query.orderBy('product.name', 'ASC');

    return query.getMany();
  }

  async findByBarcode(barcode: string): Promise<Product | null> {
    return this.productsRepository.findOne({
      where: { barcode, isActive: true },
    });
  }

  async findById(id: string): Promise<Product | null> {
    return this.productsRepository.findOne({ where: { id } });
  }

  async findByIds(ids: string[]): Promise<Product[]> {
    return this.productsRepository.find({
      where: { id: In(ids), isActive: true },
    });
  }

  async update(id: string, updateProductDto: UpdateProductDto): Promise<Product> {
    const product = await this.findById(id);

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    // Check for duplicate SKU or barcode if being updated
    const newSku = updateProductDto.sku;
    const newBarcode = updateProductDto.barcode;
    if (newSku || newBarcode) {
      const existing = await this.productsRepository.findOne({
        where: [
          { sku: newSku || product.sku },
          { barcode: newBarcode || product.barcode },
        ],
      });

      if (existing && existing.id !== id) {
        throw new ConflictException('Product with this SKU or barcode already exists');
      }
    }

    Object.assign(product, updateProductDto);
    const savedProduct = await this.productsRepository.save(product);

    // Log product update
    await this.userActivityService.createLog(null, {
      activityType: ActivityType.UPDATE,
      description: `Updated product: ${savedProduct.name}`,
    });

    return savedProduct;
  }

  async deactivate(id: string): Promise<void> {
    const product = await this.findById(id);

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    await this.productsRepository.update(id, { isActive: false });

    // Log product deactivation
    await this.userActivityService.createLog(null, {
      activityType: ActivityType.DELETE,
      description: `Deactivated product: ${product.name}`,
    });
  }

  async getCategories(): Promise<string[]> {
    const result = await this.productsRepository
      .createQueryBuilder('product')
      .select('DISTINCT product.category', 'category')
      .where('product.category IS NOT NULL')
      .getRawMany();

    return result.map((r) => r.category).filter(Boolean);
  }

  async getLowStockProducts(reorderLevel?: number): Promise<Product[]> {
    const query = this.productsRepository
      .createQueryBuilder('product')
      .leftJoin('product.inventory', 'inventory')
      .addSelect('SUM(inventory.quantity)', 'totalStock')
      .groupBy('product.id')
      .having('COALESCE(SUM(inventory.quantity), 0) <= product.reorderLevel')
      .andWhere('product.isActive = true');

    if (reorderLevel !== undefined) {
      query.having('COALESCE(SUM(inventory.quantity), 0) <= :reorderLevel', { reorderLevel });
    }

    return query.getMany();
  }
}
