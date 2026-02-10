import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Counter } from './entities/counter.entity';
import { CreateCounterDto } from './dto/create-counter.dto';
import { UpdateCounterDto } from './dto/update-counter.dto';

@Injectable()
export class CounterService {
  constructor(
    @InjectRepository(Counter)
    private readonly countersRepository: Repository<Counter>,
  ) {}

  async create(createCounterDto: CreateCounterDto): Promise<Counter> {
    const counter = this.countersRepository.create(createCounterDto);
    return this.countersRepository.save(counter);
  }

  async findAll(): Promise<Counter[]> {
    return this.countersRepository.find({
      where: { isActive: true },
      order: { name: 'ASC' },
    });
  }

  async findActive(): Promise<Counter[]> {
    return this.countersRepository.find({
      where: { isActive: true },
      order: { name: 'ASC' },
    });
  }

  async findById(id: string): Promise<Counter | null> {
    return this.countersRepository.findOne({ where: { id } });
  }

  async update(id: string, updateCounterDto: UpdateCounterDto): Promise<Counter> {
    const counter = await this.findById(id);
    
    if (!counter) {
      throw new NotFoundException('Counter not found');
    }

    Object.assign(counter, updateCounterDto);
    return this.countersRepository.save(counter);
  }

  async assignUser(counterId: string, userId: string): Promise<Counter> {
    await this.countersRepository.update(counterId, {
      currentUserId: userId,
      lastSyncAt: new Date(),
    });
    return this.findById(counterId) as Promise<Counter>;
  }

  async releaseCounter(counterId: string): Promise<Counter> {
    await this.countersRepository.update(counterId, {
      currentUserId: null,
    });
    return this.findById(counterId) as Promise<Counter>;
  }

  async updateCash(counterId: string, amount: number): Promise<Counter> {
    const counter = await this.findById(counterId);
    
    if (!counter) {
      throw new NotFoundException('Counter not found');
    }

    const newCash = parseFloat(counter.currentCash.toString()) + amount;
    
    await this.countersRepository.update(counterId, {
      currentCash: newCash,
    });
    
    return this.findById(counterId) as Promise<Counter>;
  }

  async deactivate(id: string): Promise<void> {
    await this.countersRepository.update(id, { isActive: false });
  }
}
