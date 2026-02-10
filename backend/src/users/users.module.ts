import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './entities/user.entity';
import { UserActivityLog } from './entities/user-activity-log.entity';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';
import { UserActivityService } from './user-activity.service';
import { UserActivityController } from './user-activity.controller';

@Module({
  imports: [TypeOrmModule.forFeature([User, UserActivityLog])],
  providers: [UsersService, UserActivityService],
  controllers: [UsersController, UserActivityController],
  exports: [UsersService, UserActivityService],
})
export class UsersModule {}
