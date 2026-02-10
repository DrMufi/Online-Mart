import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CashDrawerController } from './cash-drawer.controller';
import { CashDrawerService } from './cash-drawer.service';
import { CashDrawerTransaction, CashDrawerSession } from './entities/cash-drawer.entity';
import { User } from '../users/entities/user.entity';
import { UsersService } from '../users/users.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([CashDrawerTransaction, CashDrawerSession, User]),
  ],
  controllers: [CashDrawerController],
  providers: [CashDrawerService, UsersService],
  exports: [CashDrawerService],
})
export class CashDrawerModule {}
