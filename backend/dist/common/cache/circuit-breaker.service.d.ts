export declare enum CircuitState {
    CLOSED = "CLOSED",
    OPEN = "OPEN",
    HALF_OPEN = "HALF_OPEN"
}
interface CircuitBreakerConfig {
    failureThreshold: number;
    successThreshold: number;
    timeout: number;
}
export declare class CircuitBreakerService {
    private readonly logger;
    private circuits;
    getCircuitBreaker(serviceName: string, config?: Partial<CircuitBreakerConfig>): CircuitBreaker;
    execute<T>(serviceName: string, fn: () => Promise<T>, config?: Partial<CircuitBreakerConfig>): Promise<T>;
    getAllStatus(): Record<string, {
        state: CircuitState;
        failures: number;
        lastFailure?: Date;
    }>;
    resetCircuit(serviceName: string): void;
    resetAll(): void;
}
export declare class CircuitBreaker {
    private readonly name;
    private readonly config;
    state: CircuitState;
    failureCount: number;
    successCount: number;
    lastFailureTime?: Date;
    private nextAttempt;
    constructor(name: string, config: CircuitBreakerConfig);
    execute<T>(fn: () => Promise<T>): Promise<T>;
    private onSuccess;
    private onFailure;
    private open;
    reset(): void;
    getStatus(): {
        name: string;
        state: CircuitState;
        failureCount: number;
        successCount: number;
        nextAttempt: Date;
        lastFailureTime: Date;
    };
}
export declare class CircuitOpenError extends Error {
    constructor(message: string);
}
export {};
