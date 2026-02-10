"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserActivityService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const user_activity_log_entity_1 = require("./entities/user-activity-log.entity");
let UserActivityService = class UserActivityService {
    constructor(activityLogRepository) {
        this.activityLogRepository = activityLogRepository;
    }
    async createLog(userId, createActivityLogDto) {
        const log = this.activityLogRepository.create({
            ...createActivityLogDto,
            userId,
        });
        return this.activityLogRepository.save(log);
    }
    async findAll(options) {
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
    async findByUserId(userId, limit = 50, offset = 0) {
        return this.activityLogRepository.find({
            where: { userId },
            relations: ['user'],
            order: { createdAt: 'DESC' },
            take: limit,
            skip: offset,
        });
    }
    async findRecentActivity(limit = 20) {
        return this.activityLogRepository.find({
            relations: ['user'],
            order: { createdAt: 'DESC' },
            take: limit,
        });
    }
    async getActivityStats(startDate, endDate) {
        const queryBuilder = this.activityLogRepository.createQueryBuilder('log');
        if (startDate && endDate) {
            queryBuilder.where('log.createdAt BETWEEN :startDate AND :endDate', {
                startDate,
                endDate,
            });
        }
        const allLogs = await queryBuilder.getMany();
        const totalLogins = allLogs.filter((l) => l.activityType === user_activity_log_entity_1.ActivityType.LOGIN).length;
        const totalSales = allLogs.filter((l) => l.activityType === user_activity_log_entity_1.ActivityType.SALE).length;
        const totalAdjustments = allLogs.filter((l) => l.activityType === user_activity_log_entity_1.ActivityType.INVENTORY_ADJUST).length;
        const userActivityCount = allLogs.reduce((acc, log) => {
            if (log.userId) {
                acc[log.userId] = (acc[log.userId] || 0) + 1;
            }
            return acc;
        }, {});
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
};
exports.UserActivityService = UserActivityService;
exports.UserActivityService = UserActivityService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(user_activity_log_entity_1.UserActivityLog)),
    __metadata("design:paramtypes", [typeorm_2.Repository])
], UserActivityService);
//# sourceMappingURL=user-activity.service.js.map