import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { InventoryService } from './inventory.service';
import { UpdateInventoryDto } from './dto/update-inventory.dto';
import { StockAdjustmentDto } from './dto/stock-adjustment.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '../users/entities/user.entity';

@ApiTags('inventory')
@Controller('inventory')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  @Get()
  @ApiOperation({ summary: 'Get all inventory' })
  @ApiQuery({ name: 'productId', required: false })
  findAll(@Query('productId') productId?: string) {
    return this.inventoryService.findAll(productId);
  }

  @Get('product/:productId')
  @ApiOperation({ summary: 'Get product inventory' })
  getProductInventory(@Param('productId') productId: string) {
    return this.inventoryService.getProductInventory(productId);
  }

  @Get('low-stock')
  @ApiOperation({ summary: 'Get low stock products' })
  getLowStock() {
    return this.inventoryService.getLowStockProducts();
  }

  @Get('value')
  @ApiOperation({ summary: 'Get total inventory value' })
  getTotalValue() {
    return this.inventoryService.getTotalInventoryValue();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get inventory by ID' })
  findOne(@Param('id') id: string) {
    return this.inventoryService.findById(id);
  }

  @Post(':id')
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({ summary: 'Update inventory' })
  update(@Param('id') id: string, @Body() updateInventoryDto: UpdateInventoryDto) {
    return this.inventoryService.update(id, updateInventoryDto);
  }

  @Post('adjust/:productId')
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({ summary: 'Adjust stock' })
  adjustStock(
    @Param('productId') productId: string,
    @Body() adjustmentDto: StockAdjustmentDto,
  ) {
    return this.inventoryService.adjustStock(productId, adjustmentDto);
  }

  @Post('price/:productId')
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({ summary: 'Update product price' })
  updatePrice(
    @Param('productId') productId: string,
    @Body() body: { costPrice?: number; sellingPrice?: number; reason?: string },
  ) {
    return this.inventoryService.updateProductPrice(productId, body);
  }
}
