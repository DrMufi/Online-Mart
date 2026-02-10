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
exports.CounterService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const counter_entity_1 = require("./entities/counter.entity");
let CounterService = class CounterService {
    constructor(countersRepository) {
        this.countersRepository = countersRepository;
    }
    async create(createCounterDto) {
        const counter = this.countersRepository.create(createCounterDto);
        return this.countersRepository.save(counter);
    }
    async findAll() {
        return this.countersRepository.find({
            where: { isActive: true },
            order: { name: 'ASC' },
        });
    }
    async findActive() {
        return this.countersRepository.find({
            where: { isActive: true },
            order: { name: 'ASC' },
        });
    }
    async findById(id) {
        return this.countersRepository.findOne({ where: { id } });
    }
    async update(id, updateCounterDto) {
        const counter = await this.findById(id);
        if (!counter) {
            throw new common_1.NotFoundException('Counter not found');
        }
        Object.assign(counter, updateCounterDto);
        return this.countersRepository.save(counter);
    }
    async assignUser(counterId, userId) {
        await this.countersRepository.update(counterId, {
            currentUserId: userId,
            lastSyncAt: new Date(),
        });
        return this.findById(counterId);
    }
    async releaseCounter(counterId) {
        await this.countersRepository.update(counterId, {
            currentUserId: null,
        });
        return this.findById(counterId);
    }
    async updateCash(counterId, amount) {
        const counter = await this.findById(counterId);
        if (!counter) {
            throw new common_1.NotFoundException('Counter not found');
        }
        const newCash = parseFloat(counter.currentCash.toString()) + amount;
        await this.countersRepository.update(counterId, {
            currentCash: newCash,
        });
        return this.findById(counterId);
    }
    async deactivate(id) {
        await this.countersRepository.update(id, { isActive: false });
    }
};
exports.CounterService = CounterService;
exports.CounterService = CounterService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(counter_entity_1.Counter)),
    __metadata("design:paramtypes", [typeorm_2.Repository])
], CounterService);
//# sourceMappingURL=counter.service.js.map