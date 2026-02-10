import { IsString, IsNumber, IsOptional, Min, IsBoolean, IsUUID } from 'class-validator';

export class OpenDrawerDto {
  @IsNumber()
  @Min(0)
  openingBalance: number;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class CloseDrawerDto {
  @IsNumber()
  @Min(0)
  closingBalance: number;

  @IsOptional()
  @IsString()
  notes?: string;

  // Manager verification fields
  @IsOptional()
  @IsUUID()
  managerId?: string;

  @IsOptional()
  @IsString()
  managerPin?: string;
}

export class ManagerVerifyDto {
  @IsUUID()
  managerId: string;

  @IsString()
  managerPin: string;

  @IsBoolean()
  approved: boolean;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class TransactionDto {
  @IsNumber()
  @Min(0)
  amount: number;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  referenceId?: string;

  @IsOptional()
  @IsString()
  referenceType?: string;
}

export class WithdrawDto {
  @IsNumber()
  @Min(0)
  amount: number;

  @IsString()
  reason: string;
}

export class DepositDto {
  @IsNumber()
  @Min(0)
  amount: number;

  @IsString()
  description: string;
}
