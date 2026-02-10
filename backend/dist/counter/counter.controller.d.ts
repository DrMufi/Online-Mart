import { CounterService } from './counter.service';
import { CreateCounterDto } from './dto/create-counter.dto';
import { UpdateCounterDto } from './dto/update-counter.dto';
export declare class CounterController {
    private readonly counterService;
    constructor(counterService: CounterService);
    create(createCounterDto: CreateCounterDto): Promise<import("./entities/counter.entity").Counter>;
    findAll(): Promise<import("./entities/counter.entity").Counter[]>;
    findActive(): Promise<import("./entities/counter.entity").Counter[]>;
    findOne(id: string): Promise<import("./entities/counter.entity").Counter>;
    update(id: string, updateCounterDto: UpdateCounterDto): Promise<import("./entities/counter.entity").Counter>;
    assignUser(id: string, req: any): Promise<import("./entities/counter.entity").Counter>;
    releaseCounter(id: string): Promise<import("./entities/counter.entity").Counter>;
    updateCash(id: string, amount: number): Promise<import("./entities/counter.entity").Counter>;
    deactivate(id: string): Promise<void>;
}
