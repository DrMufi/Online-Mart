import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, Like } from 'typeorm';
import { UserActivityLog, ActivityType } from './entities/user-activity-log.entity';
import { CreateActivityLogDto } from './dto/create-activity-log.dto';

@Injectable()
export class UserActivityService {
  constructor(
    @InjectRepository(UserActivityLog)
    private readonly activityLogRepository: Repository<UserActivityLog>,
  ) {}

  async createLog(
    userId: string | null,
    createActivityLogDto: CreateActivityLogDto,
  ): Promise<UserActivityLog> {
    const log = this.activityLogRepository.create({
      ...createActivityLogDto,
      userId,
    });
    return this.activityLogRepository.save(log);
  }

  async findAll(
    options?: {
      userId?: string;
      activityType?: ActivityType;
      startDate?: Date;
      endDate?: Date;
      limit?: number;
      offset?: number;
    },
  ): Promise<{ logs: UserActivityLog[]; total: number }> {
    const { userId, activityType, startDate, endDate, limit = 50, offset = 0 } = options || {};

    const queryBuilder = this.activityLogRepository
      .createQueryBuilder('log')
      .leftJoinAndSelect('log.user', 'user')
      .orderBy('log.createdAt', 'DESC');

    if (userId) {
      queryBuilder.andWhere('log.userId = :userId', { userId });
    }

    if (activityType) {
      queryBuilder.andWhere('log.activityType = :activityType', { activityType });
    }

    if (startDate && endDate) {
      queryBuilder.andWhere('log.createdAt BETWEEN :startDate AND :endDate', {
        startDate,
        endDate,
      });
    }

    const [logs, total] = await queryBuilder
      .take(limit)
      .skip(offset)
      .getManyAndCount();

    return { logs, total };
  }

  async findByUserId(
    userId: string,
    limit = 50,
    offset = 0,
  ): Promise<UserActivityLog[]> {
    return this.activityLogRepository.find({
      where: { userId },
      relations: ['user'],
      order: { createdAt: 'DESC' },
      take: limit,
      skip: offset,
    });
  }

  async findRecentActivity(limit = 20): Promise<UserActivityLog[]> {
    return this.activityLogRepository.find({
      relations: ['user'],
      order: { createdAt: 'DESC' },
      take: limit,
    });
  }

  async getActivityStats(
    startDate?: Date,
    endDate?: Date,
  ): Promise<{
    totalLogins: number;
    totalSales: number;
    totalAdjustments: number;
    recentUsers: { userId: string; count: number }[];
  }> {
    const queryBuilder = this.activityLogRepository.createQueryBuilder('log');

    if (startDate && endDate) {
      queryBuilder.where('log.createdAt BETWEEN :startDate AND :endDate', {
        startDate,
        endDate,
      });
    }

    const allLogs = await queryBuilder.getMany();

    const totalLogins = allLogs.filter((l) => l.activityType === ActivityType.LOGIN).length;
    const totalSales = allLogs.filter((l) => l.activityType === ActivityType.SALE).length;
    const totalAdjustments = allLogs.filter(
      (l) => l.activityType === ActivityType.INVENTORY_ADJUST,
    ).length;

    const userActivityCount = allLogs.reduce((acc, log) => {
      if (log.userId) {
        acc[log.userId] = (acc[log.userId] || 0) + 1;
      }
      return acc;
    }, {} as Record<string, number>);

    const recentUsers = Object.entries(userActivityCount)
      .map(([userId, count]) => ({ userId, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    return {
      totalLogins,
      totalSales,
      totalAdjustments,
      recentUsers,
    };
  }
}
