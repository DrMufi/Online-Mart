import { IsString, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class RefundSaleDto {
  @ApiProperty({ description: 'Reason for refund' })
  @IsString()
  reason: string;

  @ApiProperty({ required: false, description: 'Additional notes' })
  @IsString()
  @IsOptional()
  notes?: string;
}
