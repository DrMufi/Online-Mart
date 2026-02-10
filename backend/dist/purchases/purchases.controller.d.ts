import { PurchasesService } from './purchases.service';
import { CreatePurchaseDto } from './dto/create-purchase.dto';
import { CreateSupplierDto } from './dto/create-supplier.dto';
export declare class PurchasesController {
    private readonly purchasesService;
    constructor(purchasesService: PurchasesService);
    createSupplier(createSupplierDto: CreateSupplierDto): Promise<import("./entities/supplier.entity").Supplier>;
    findAllSuppliers(): Promise<import("./entities/supplier.entity").Supplier[]>;
    updateSupplier(id: string, updateSupplierDto: Partial<CreateSupplierDto>): Promise<import("./entities/supplier.entity").Supplier>;
    createPurchase(createPurchaseDto: CreatePurchaseDto, req: any): Promise<import("./entities/purchase.entity").Purchase>;
    findAllPurchases(startDate?: Date, endDate?: Date): Promise<import("./entities/purchase.entity").Purchase[]>;
    findOne(id: string): Promise<import("./entities/purchase.entity").Purchase>;
}
