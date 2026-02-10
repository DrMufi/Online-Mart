import { Injectable, Logger, Inject, forwardRef } from '@nestjs/common';
import { ProductsService } from '../products/products.service';
import { SalesService } from '../sales/sales.service';
import { InventoryService } from '../inventory/inventory.service';
import { CreateSaleDto } from '../sales/dto/create-sale.dto';
import { Sale } from '../sales/entities/sale.entity';

@Injectable()
export class PosService {
  private readonly logger = new Logger(PosService.name);

  constructor(
    private readonly productsService: ProductsService,
    @Inject(forwardRef(() => SalesService))
    private readonly salesService: SalesService,
    @Inject(forwardRef(() => InventoryService))
    private readonly inventoryService: InventoryService,
  ) {}

  async searchProducts(query: string): Promise<any[]> {
    return this.productsService.findAll(query);
  }

  async getProductByBarcode(barcode: string): Promise<any> {
    return this.productsService.findByBarcode(barcode);
  }

  async getProductInventory(productId: string): Promise<number> {
    return this.inventoryService.getProductInventory(productId);
  }

  async processSale(createSaleDto: CreateSaleDto, userId: string, offlineMode: boolean = false): Promise<Sale> {
    if (offlineMode) {
      // In offline mode, we don't process immediately
      // Just validate and return the sale data for local storage
      return this.validateSale(createSaleDto) as any;
    }

    return this.salesService.create(createSaleDto, userId);
  }

  async processOfflineSale(
    createSaleDto: CreateSaleDto,
    userId: string,
    offlineId: string,
  ): Promise<Sale> {
    return this.salesService.createOfflineSale(createSaleDto, userId, offlineId);
  }

  private async validateSale(createSaleDto: CreateSaleDto): Promise<any> {
    const items = [];
    let subtotal = 0;

    for (const item of createSaleDto.items) {
      const product = await this.productsService.findById(item.productId);
      
      if (!product) {
        throw new Error(`Product not found: ${item.productId}`);
      }

      const inventory = await this.inventoryService.getProductInventory(item.productId);
      
      if (inventory < item.quantity) {
        throw new Error(`Insufficient stock for ${product.name}`);
      }

      const itemTotal = item.quantity * item.unitPrice;
      subtotal += itemTotal;

      items.push({
        ...item,
        productName: product.name,
        productSku: product.sku,
        totalPrice: itemTotal,
      });
    }

    const discountAmount = subtotal * (createSaleDto.discountPercent || 0) / 100;
    const taxAmount = (subtotal - discountAmount) * (createSaleDto.taxPercent || 0) / 100;
    const totalAmount = subtotal - discountAmount + taxAmount;

    return {
      items,
      subtotal,
      discountAmount,
      discountPercent: createSaleDto.discountPercent || 0,
      taxAmount,
      taxPercent: createSaleDto.taxPercent || 0,
      totalAmount,
      paymentMethod: createSaleDto.paymentMethod,
      customerName: createSaleDto.customerName,
      customerPhone: createSaleDto.customerPhone,
    };
  }

  async calculateTotals(items: Array<{ productId: string; quantity: number; unitPrice: number; discountPercent?: number; taxRate?: number }>): Promise<any> {
    let subtotal = 0;
    let totalDiscount = 0;
    let totalTax = 0;

    for (const item of items) {
      const itemTotal = item.quantity * item.unitPrice;
      const discountAmount = itemTotal * (item.discountPercent || 0) / 100;
      const taxableAmount = itemTotal - discountAmount;
      const taxAmount = taxableAmount * (item.taxRate || 0) / 100;

      subtotal += itemTotal;
      totalDiscount += discountAmount;
      totalTax += taxAmount;
    }

    return {
      subtotal,
      discountAmount: totalDiscount,
      taxAmount: totalTax,
      totalAmount: subtotal - totalDiscount + totalTax,
    };
  }
}
