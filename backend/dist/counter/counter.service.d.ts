import { Repository } from 'typeorm';
import { Counter } from './entities/counter.entity';
import { CreateCounterDto } from './dto/create-counter.dto';
import { UpdateCounterDto } from './dto/update-counter.dto';
export declare class CounterService {
    private readonly countersRepository;
    constructor(countersRepository: Repository<Counter>);
    create(createCounterDto: CreateCounterDto): Promise<Counter>;
    findAll(): Promise<Counter[]>;
    findActive(): Promise<Counter[]>;
    findById(id: string): Promise<Counter | null>;
    update(id: string, updateCounterDto: UpdateCounterDto): Promise<Counter>;
    assignUser(counterId: string, userId: string): Promise<Counter>;
    releaseCounter(counterId: string): Promise<Counter>;
    updateCash(counterId: string, amount: number): Promise<Counter>;
    deactivate(id: string): Promise<void>;
}
