import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '../users/entities/user.entity';
import { CashDrawerService } from './cash-drawer.service';
import { OpenDrawerDto, CloseDrawerDto, WithdrawDto, DepositDto, ManagerVerifyDto } from './dto/cash-drawer.dto';

@Controller('cash-drawer')
@UseGuards(JwtAuthGuard, RolesGuard)
export class CashDrawerController {
  constructor(private readonly cashDrawerService: CashDrawerService) {}

  @Post('open')
  async openDrawer(@Request() req, @Body() dto: OpenDrawerDto) {
    return this.cashDrawerService.openDrawer(req.user.id, dto);
  }

  @Post('close')
  async closeDrawer(@Request() req, @Body() dto: CloseDrawerDto) {
    return this.cashDrawerService.closeDrawer(req.user.id, req.user.role, dto);
  }

  @Get('session')
  async getCurrentSession() {
    return this.cashDrawerService.getCurrentSession();
  }

  @Get('balance')
  async getBalance() {
    return this.cashDrawerService.getCurrentBalance();
  }

  @Post('withdraw')
  async withdraw(@Request() req, @Body() dto: WithdrawDto) {
    return this.cashDrawerService.withdraw(req.user.id, dto);
  }

  @Post('deposit')
  async deposit(@Request() req, @Body() dto: DepositDto) {
    return this.cashDrawerService.deposit(req.user.id, dto);
  }

  @Get('transactions')
  async getTransactions(
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('limit') limit?: string,
  ) {
    return this.cashDrawerService.getTransactions(
      startDate ? new Date(startDate) : undefined,
      endDate ? new Date(endDate) : undefined,
      limit ? parseInt(limit) : 50,
    );
  }

  @Get('history')
  async getSessionHistory(@Query('limit') limit?: string) {
    return this.cashDrawerService.getSessionHistory(
      limit ? parseInt(limit) : 10,
    );
  }

  // Only managers can trigger the cash drawer
  @Post('trigger')
  @Roles(UserRole.MANAGER, UserRole.ADMIN)
  async triggerDrawer(@Request() req) {
    await this.cashDrawerService.triggerDrawer();
    return { 
      success: true, 
      message: 'Cash drawer triggered successfully',
      triggeredBy: req.user.username,
      triggeredAt: new Date()
    };
  }

  // Manager verification endpoint
  @Post('verify-close')
  @Roles(UserRole.MANAGER, UserRole.ADMIN)
  async verifyClose(@Body() dto: ManagerVerifyDto) {
    return this.cashDrawerService.managerVerifyClose(
      dto.managerId,
      dto.managerPin,
      dto.approved,
      dto.notes
    );
  }
}
