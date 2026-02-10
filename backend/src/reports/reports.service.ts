import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between } from 'typeorm';
import { Sale, SaleStatus, PaymentMethod } from '../sales/entities/sale.entity';
import { SaleItem } from '../sales/entities/sale-item.entity';
import { Inventory } from '../inventory/entities/inventory.entity';

interface PaymentBreakdown {
  count: number;
  amount: number;
}

@Injectable()
export class ReportsService {
  private readonly logger = new Logger(ReportsService.name);

  constructor(
    @InjectRepository(Sale)
    private readonly salesRepository: Repository<Sale>,
    @InjectRepository(SaleItem)
    private readonly saleItemsRepository: Repository<SaleItem>,
    @InjectRepository(Inventory)
    private readonly inventoryRepository: Repository<Inventory>,
  ) {}

  async getDailySalesReport(date: Date): Promise<any> {
    const startDate = new Date(date);
    startDate.setHours(0, 0, 0, 0);
    
    const endDate = new Date(date);
    endDate.setHours(23, 59, 59, 999);

    const sales = await this.salesRepository.find({
      where: {
        createdAt: Between(startDate, endDate),
        status: SaleStatus.COMPLETED,
      },
      relations: ['items', 'counter'],
    });

    const paymentBreakdown: Partial<Record<PaymentMethod, PaymentBreakdown>> = {}

    const summary = {
      totalSales: sales.length,
      totalAmount: 0,
      totalDiscount: 0,
      totalTax: 0,
      paymentBreakdown,
    };

    for (const sale of sales) {
      summary.totalAmount += parseFloat(sale.totalAmount.toString());
      summary.totalDiscount += parseFloat(sale.discountAmount.toString());
      summary.totalTax += parseFloat(sale.taxAmount.toString());

      const method = sale.paymentMethod as PaymentMethod;
      if (!summary.paymentBreakdown[method]) {
        summary.paymentBreakdown[method] = { count: 0, amount: 0 };
      }
      summary.paymentBreakdown[method].count++;
      summary.paymentBreakdown[method].amount += parseFloat(sale.totalAmount.toString());
    }

    return {
      date: date.toISOString().split('T')[0],
      summary,
      sales: sales.map((s) => ({
        invoiceNumber: s.invoiceNumber,
        totalAmount: s.totalAmount,
        paymentMethod: s.paymentMethod,
        createdAt: s.createdAt,
        counter: s.counter?.name,
      })),
    };
  }

  async getMonthlySalesReport(year: number, month: number): Promise<any> {
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0, 23, 59, 59, 999);

    const dailyData = await this.salesRepository
      .createQueryBuilder('sale')
      .select("DATE(sale.createdAt)", 'date')
      .addSelect('COUNT(*)', 'count')
      .addSelect('COALESCE(SUM(sale.totalAmount), 0)', 'amount')
      .where('sale.createdAt BETWEEN :startDate AND :endDate', { startDate, endDate })
      .andWhere('sale.status = :status', { status: SaleStatus.COMPLETED })
      .groupBy('DATE(sale.createdAt)')
      .orderBy('date', 'ASC')
      .getRawMany();

    return {
      year,
      month,
      dailyData: dailyData.map((d) => ({
        date: d.date,
        count: parseInt(d.count),
        amount: parseFloat(d.amount),
      })),
    };
  }

  async getTopSellingItems(startDate: Date, endDate: Date, limit: number = 10): Promise<any[]> {
    const items = await this.saleItemsRepository
      .createQueryBuilder('item')
      .innerJoin('item.sale', 'sale')
      .select('item.productId', 'productId')
      .addSelect('item.productName', 'productName')
      .addSelect('SUM(item.quantity)', 'totalQuantity')
      .addSelect('SUM(item.netAmount)', 'totalAmount')
      .where('sale.status = :status', { status: SaleStatus.COMPLETED })
      .andWhere('sale.createdAt BETWEEN :startDate AND :endDate', { startDate, endDate })
      .groupBy('item.productId')
      .addGroupBy('item.productName')
      .orderBy('totalQuantity', 'DESC')
      .limit(limit)
      .getRawMany();

    return items.map((i) => ({
      productId: i.productId,
      productName: i.productName,
      totalQuantity: parseInt(i.totalQuantity),
      totalAmount: parseFloat(i.totalAmount),
    }));
  }

  async getProfitReport(startDate: Date, endDate: Date): Promise<any> {
    const sales = await this.saleItemsRepository
      .createQueryBuilder('item')
      .innerJoin('item.sale', 'sale')
      .select([
        'item.productId',
        'item.productName',
        'SUM(item.quantity) as quantity',
        'SUM(item.costPrice * item.quantity) as costAmount',
        'SUM(item.netAmount) as revenueAmount',
      ])
      .where('sale.status = :status', { status: SaleStatus.COMPLETED })
      .andWhere('sale.createdAt BETWEEN :startDate AND :endDate', { startDate, endDate })
      .groupBy('item.productId')
      .addGroupBy('item.productName')
      .getRawMany();

    let totalCost = 0;
    let totalRevenue = 0;

    const items = sales.map((s) => {
      const cost = parseFloat(s.costAmount) || 0;
      const revenue = parseFloat(s.revenueAmount) || 0;
      const profit = revenue - cost;

      totalCost += cost;
      totalRevenue += revenue;

      return {
        productId: s.productId,
        productName: s.productName,
        quantity: parseInt(s.quantity),
        costAmount: cost,
        revenueAmount: revenue,
        profitAmount: profit,
        profitMargin: revenue > 0 ? (profit / revenue) * 100 : 0,
      };
    });

    return {
      startDate,
      endDate,
      totalCost,
      totalRevenue,
      totalProfit: totalRevenue - totalCost,
      items: items.sort((a, b) => b.profitAmount - a.profitAmount),
    };
  }

  async getDashboardStats(): Promise<any> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const todaySales = await this.salesRepository
      .createQueryBuilder('sale')
      .select('COUNT(*)', 'count')
      .addSelect('COALESCE(SUM(sale.totalAmount), 0)', 'amount')
      .where('sale.createdAt >= :today', { today })
      .andWhere('sale.status = :status', { status: SaleStatus.COMPLETED })
      .getRawOne();

    const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
    const monthSales = await this.salesRepository
      .createQueryBuilder('sale')
      .select('COALESCE(SUM(sale.totalAmount), 0)', 'amount')
      .where('sale.createdAt >= :monthStart', { monthStart })
      .andWhere('sale.status = :status', { status: SaleStatus.COMPLETED })
      .getRawOne();

    // Get low stock count
    const lowStockCount = await this.inventoryRepository
      .createQueryBuilder('inventory')
      .where('inventory.quantity <= inventory.lowStockThreshold')
      .getCount();

    return {
      todaySales: {
        count: parseInt(todaySales.count) || 0,
        amount: parseFloat(todaySales.amount) || 0,
      },
      monthSales: parseFloat(monthSales.amount) || 0,
      lowStockCount: lowStockCount || 0,
    };
  }
}
