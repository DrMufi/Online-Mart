import {
  Controller,
  Get,
  Post,
  Body,
  UseGuards,
  Request,
  Param,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { SyncService, SyncResult } from './sync.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '../users/entities/user.entity';

@ApiTags('sync')
@Controller('sync')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class SyncController {
  constructor(private readonly syncService: SyncService) {}

  @Post('sales')
  @ApiOperation({ summary: 'Sync offline sales to server' })
  async syncSales(
    @Body()
    sales: Array<{
      offlineId: string;
      sale: any;
    }>,
    @Request() req: any,
  ): Promise<SyncResult> {
    return this.syncService.syncSales(sales, req.user.id);
  }

  @Get('status')
  @ApiOperation({ summary: 'Get sync status' })
  getSyncStatus() {
    return this.syncService.getSyncStatus();
  }

  @Get('conflicts')
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({ summary: 'Get conflicted sales' })
  getConflictedSales() {
    return this.syncService.getConflictedSales();
  }

  @Post('conflicts/:id/resolve')
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({ summary: 'Resolve sync conflict' })
  resolveConflict(
    @Param('id') id: string,
    @Body() body: { resolution: 'keep_server' | 'keep_local'; localSale?: any },
  ) {
    return this.syncService.resolveConflict(id, body.resolution, body.localSale);
  }
}
