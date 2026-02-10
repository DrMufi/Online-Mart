import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { SalesService } from './sales.service';
import { CreateSaleDto } from './dto/create-sale.dto';
import { RefundSaleDto } from './dto/refund-sale.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '../users/entities/user.entity';
import { SaleStatus } from './entities/sale.entity';

@ApiTags('sales')
@Controller('sales')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class SalesController {
  constructor(private readonly salesService: SalesService) {}

  @Post()
  @ApiOperation({ summary: 'Create new sale' })
  create(@Body() createSaleDto: CreateSaleDto, @Request() req: any) {
    return this.salesService.create(createSaleDto, req.user.id);
  }

  @Post('offline')
  @ApiOperation({ summary: 'Create offline sale (for sync later)' })
  createOfflineSale(
    @Body() createSaleDto: CreateSaleDto,
    @Query('offlineId') offlineId: string,
    @Request() req: any,
  ) {
    return this.salesService.createOfflineSale(createSaleDto, req.user.id, offlineId);
  }

  @Get()
  @ApiOperation({ summary: 'Get all sales' })
  @ApiQuery({ name: 'startDate', required: false })
  @ApiQuery({ name: 'endDate', required: false })
  @ApiQuery({ name: 'counterId', required: false })
  @ApiQuery({ name: 'status', enum: SaleStatus, required: false })
  findAll(
    @Query('startDate') startDate?: Date,
    @Query('endDate') endDate?: Date,
    @Query('counterId') counterId?: string,
    @Query('status') status?: SaleStatus,
  ) {
    return this.salesService.findAll(startDate, endDate, counterId, status);
  }

  @Get('today')
  @ApiOperation({ summary: 'Get today sales summary' })
  getTodaySales(@Request() req: any) {
    return this.salesService.getTodaySales(req.user.id);
  }

  @Get('pending-sync')
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({ summary: 'Get pending sync sales' })
  getPendingSync() {
    return this.salesService.getPendingSyncSales();
  }

  @Get('invoice/:invoiceNumber')
  @ApiOperation({ summary: 'Get sale by invoice number' })
  findByInvoice(@Param('invoiceNumber') invoiceNumber: string) {
    return this.salesService.findByInvoice(invoiceNumber);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get sale by ID' })
  findOne(@Param('id') id: string) {
    return this.salesService.findById(id);
  }

  @Post(':id/refund')
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({ summary: 'Refund a sale' })
  refund(
    @Param('id') id: string,
    @Body() refundDto: RefundSaleDto,
    @Request() req: any,
  ) {
    return this.salesService.refund(id, refundDto, req.user.id);
  }

  @Post('cleanup')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Delete old completed sales (older than 7 days)' })
  cleanupOldReceipts(@Query('days') days?: number) {
    return this.salesService.cleanupOldReceipts(days);
  }
}
