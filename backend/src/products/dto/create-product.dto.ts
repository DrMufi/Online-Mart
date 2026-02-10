import { IsString, IsNotEmpty, IsNumber, IsOptional, Min, IsEnum } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateProductDto {
  @ApiProperty({ example: 'SKU001' })
  @IsString()
  @IsNotEmpty()
  sku: string;

  @ApiProperty({ example: '1234567890123' })
  @IsString()
  @IsNotEmpty()
  barcode: string;

  @ApiProperty({ example: 'Colgate Toothpaste' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: 'Premium toothpaste with fluoride', required: false })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({ example: 'Toiletries', required: false })
  @IsString()
  @IsOptional()
  category?: string;

  @ApiProperty({ example: 150.00 })
  @IsNumber()
  @IsNotEmpty()
  @Min(0)
  sellingPrice: number;

  @ApiProperty({ example: 100.00, required: false })
  @IsNumber()
  @IsNotEmpty()
  @Min(0)
  @IsOptional()
  costPrice?: number;

  @ApiProperty({ example: 'PKR', required: false })
  @IsString()
  @IsOptional()
  currency?: string;

  @ApiProperty({ example: 'pcs', required: false })
  @IsString()
  @IsOptional()
  unit?: string;

  @ApiProperty({ example: 10, required: false })
  @IsNumber()
  @IsOptional()
  reorderLevel?: number;

  @ApiProperty({ example: 50, required: false })
  @IsNumber()
  @IsOptional()
  reorderQuantity?: number;

  @ApiProperty({ example: 0, required: false })
  @IsNumber()
  @IsOptional()
  taxRate?: number;

  @ApiProperty({ example: 100, required: false, description: 'Initial stock quantity for new products' })
  @IsNumber()
  @IsOptional()
  @Min(0)
  initialStock?: number;
}
