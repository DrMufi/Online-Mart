import { CreateProductDto } from './create-product.dto';
declare const UpdateProductDto_base: import("@nestjs/mapped-types").MappedType<Partial<Omit<CreateProductDto, "sku" | "barcode">>>;
export declare class UpdateProductDto extends UpdateProductDto_base {
    sku?: string;
    barcode?: string;
}
export {};
