import { ReportsService } from './reports.service';
export declare class ReportsController {
    private readonly reportsService;
    constructor(reportsService: ReportsService);
    getDashboardStats(): Promise<any>;
    getDailyReport(date?: string): Promise<any>;
    getMonthlyReport(year: number, month: number): Promise<any>;
    getTopSelling(startDate: string, endDate: string, limit?: number): Promise<any[]>;
    getProfitReport(startDate: string, endDate: string): Promise<any>;
}
