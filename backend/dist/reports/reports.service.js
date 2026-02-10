"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var ReportsService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReportsService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const sale_entity_1 = require("../sales/entities/sale.entity");
const sale_item_entity_1 = require("../sales/entities/sale-item.entity");
const inventory_entity_1 = require("../inventory/entities/inventory.entity");
let ReportsService = ReportsService_1 = class ReportsService {
    constructor(salesRepository, saleItemsRepository, inventoryRepository) {
        this.salesRepository = salesRepository;
        this.saleItemsRepository = saleItemsRepository;
        this.inventoryRepository = inventoryRepository;
        this.logger = new common_1.Logger(ReportsService_1.name);
    }
    async getDailySalesReport(date) {
        const startDate = new Date(date);
        startDate.setHours(0, 0, 0, 0);
        const endDate = new Date(date);
        endDate.setHours(23, 59, 59, 999);
        const sales = await this.salesRepository.find({
            where: {
                createdAt: (0, typeorm_2.Between)(startDate, endDate),
                status: sale_entity_1.SaleStatus.COMPLETED,
            },
            relations: ['items', 'counter'],
        });
        const paymentBreakdown = {};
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
            const method = sale.paymentMethod;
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
    async getMonthlySalesReport(year, month) {
        const startDate = new Date(year, month - 1, 1);
        const endDate = new Date(year, month, 0, 23, 59, 59, 999);
        const dailyData = await this.salesRepository
            .createQueryBuilder('sale')
            .select("DATE(sale.createdAt)", 'date')
            .addSelect('COUNT(*)', 'count')
            .addSelect('COALESCE(SUM(sale.totalAmount), 0)', 'amount')
            .where('sale.createdAt BETWEEN :startDate AND :endDate', { startDate, endDate })
            .andWhere('sale.status = :status', { status: sale_entity_1.SaleStatus.COMPLETED })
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
    async getTopSellingItems(startDate, endDate, limit = 10) {
        const items = await this.saleItemsRepository
            .createQueryBuilder('item')
            .innerJoin('item.sale', 'sale')
            .select('item.productId', 'productId')
            .addSelect('item.productName', 'productName')
            .addSelect('SUM(item.quantity)', 'totalQuantity')
            .addSelect('SUM(item.netAmount)', 'totalAmount')
            .where('sale.status = :status', { status: sale_entity_1.SaleStatus.COMPLETED })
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
    async getProfitReport(startDate, endDate) {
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
            .where('sale.status = :status', { status: sale_entity_1.SaleStatus.COMPLETED })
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
    async getDashboardStats() {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const todaySales = await this.salesRepository
            .createQueryBuilder('sale')
            .select('COUNT(*)', 'count')
            .addSelect('COALESCE(SUM(sale.totalAmount), 0)', 'amount')
            .where('sale.createdAt >= :today', { today })
            .andWhere('sale.status = :status', { status: sale_entity_1.SaleStatus.COMPLETED })
            .getRawOne();
        const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
        const monthSales = await this.salesRepository
            .createQueryBuilder('sale')
            .select('COALESCE(SUM(sale.totalAmount), 0)', 'amount')
            .where('sale.createdAt >= :monthStart', { monthStart })
            .andWhere('sale.status = :status', { status: sale_entity_1.SaleStatus.COMPLETED })
            .getRawOne();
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
};
exports.ReportsService = ReportsService;
exports.ReportsService = ReportsService = ReportsService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(sale_entity_1.Sale)),
    __param(1, (0, typeorm_1.InjectRepository)(sale_item_entity_1.SaleItem)),
    __param(2, (0, typeorm_1.InjectRepository)(inventory_entity_1.Inventory)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository])
], ReportsService);
//# sourceMappingURL=reports.service.js.map