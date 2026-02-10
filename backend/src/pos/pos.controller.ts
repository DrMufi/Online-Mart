import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  Param,
  UseGuards,
  Request,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { PosService } from './pos.service';
import { CreateSaleDto } from '../sales/dto/create-sale.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('pos')
@Controller('pos')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class PosController {
  constructor(private readonly posService: PosService) {}

  @Get('products/search')
  @ApiOperation({ summary: 'Search products for POS' })
  @ApiQuery({ name: 'q', required: false })
  searchProducts(@Query('q') query?: string) {
    return this.posService.searchProducts(query);
  }

  @Get('products/barcode/:barcode')
  @ApiOperation({ summary: 'Get product by barcode' })
  getProductByBarcode(@Param('barcode') barcode: string) {
    return this.posService.getProductByBarcode(barcode);
  }

  @Get('products/:productId/inventory')
  @ApiOperation({ summary: 'Get product inventory' })
  getProductInventory(@Param('productId') productId: string) {
    return this.posService.getProductInventory(productId);
  }

  @Post('calculate-totals')
  @ApiOperation({ summary: 'Calculate sale totals' })
  calculateTotals(
    @Body()
    items: Array<{
      productId: string;
      quantity: number;
      unitPrice: number;
      discountPercent?: number;
      taxRate?: number;
    }>,
  ) {
    return this.posService.calculateTotals(items);
  }

  @Post('process-sale')
  @ApiOperation({ summary: 'Process a sale' })
  processSale(
    @Body() createSaleDto: CreateSaleDto,
    @Request() req: any,
    @Query('offline') offline?: boolean,
  ) {
    return this.posService.processSale(createSaleDto, req.user.id, offline);
  }

  @Post('process-offline-sale')
  @ApiOperation({ summary: 'Process offline sale' })
  processOfflineSale(
    @Body() createSaleDto: CreateSaleDto,
    @Request() req: any,
    @Query('offlineId') offlineId: string,
  ) {
    return this.posService.processOfflineSale(createSaleDto, req.user.id, offlineId);
  }
}
