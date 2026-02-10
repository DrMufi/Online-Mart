import { IsString, IsNumber, IsOptional, IsDateString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class StockAdjustmentDto {
  @ApiProperty({ description: 'Quantity to add (positive) or deduct (negative)' })
  @IsNumber()
  quantity: number;

  @ApiProperty({ required: false })
  @IsString()
  @IsOptional()
  batchNumber?: string;

  @ApiProperty({ required: false, description: 'Expiry date in DD-MM-YYYY format' })
  @IsOptional()
  expiryDate?: string | Date;

  @ApiProperty({ required: false })
  @IsString()
  @IsOptional()
  location?: string;

  @ApiProperty({ required: false })
  @IsString()
  @IsOptional()
  reason?: string;
}
