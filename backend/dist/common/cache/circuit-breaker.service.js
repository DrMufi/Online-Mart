"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var CircuitBreakerService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.CircuitOpenError = exports.CircuitBreaker = exports.CircuitBreakerService = exports.CircuitState = void 0;
const common_1 = require("@nestjs/common");
var CircuitState;
(function (CircuitState) {
    CircuitState["CLOSED"] = "CLOSED";
    CircuitState["OPEN"] = "OPEN";
    CircuitState["HALF_OPEN"] = "HALF_OPEN";
})(CircuitState || (exports.CircuitState = CircuitState = {}));
let CircuitBreakerService = CircuitBreakerService_1 = class CircuitBreakerService {
    constructor() {
        this.logger = new common_1.Logger(CircuitBreakerService_1.name);
        this.circuits = new Map();
    }
    getCircuitBreaker(serviceName, config) {
        if (!this.circuits.has(serviceName)) {
            const defaultConfig = {
                failureThreshold: 5,
                successThreshold: 2,
                timeout: 30000,
            };
            this.circuits.set(serviceName, new CircuitBreaker(serviceName, { ...defaultConfig, ...config }));
        }
        return this.circuits.get(serviceName);
    }
    async execute(serviceName, fn, config) {
        const circuit = this.getCircuitBreaker(serviceName, config);
        return circuit.execute(fn);
    }
    getAllStatus() {
        const status = {};
        for (const [name, circuit] of this.circuits) {
            status[name] = {
                state: circuit.state,
                failures: circuit.failureCount,
                lastFailure: circuit.lastFailureTime,
            };
        }
        return status;
    }
    resetCircuit(serviceName) {
        const circuit = this.circuits.get(serviceName);
        if (circuit) {
            circuit.reset();
        }
    }
    resetAll() {
        for (const circuit of this.circuits.values()) {
            circuit.reset();
        }
    }
};
exports.CircuitBreakerService = CircuitBreakerService;
exports.CircuitBreakerService = CircuitBreakerService = CircuitBreakerService_1 = __decorate([
    (0, common_1.Injectable)()
], CircuitBreakerService);
class CircuitBreaker {
    constructor(name, config) {
        this.name = name;
        this.config = config;
        this.state = CircuitState.CLOSED;
        this.failureCount = 0;
        this.successCount = 0;
        this.nextAttempt = new Date();
    }
    async execute(fn) {
        if (this.state === CircuitState.OPEN) {
            if (Date.now() >= this.nextAttempt.getTime()) {
                this.state = CircuitState.HALF_OPEN;
            }
            else {
                throw new CircuitOpenError(`Circuit ${this.name} is OPEN, retry after ${this.nextAttempt.toISOString()}`);
            }
        }
        try {
            const result = await fn();
            this.onSuccess();
            return result;
        }
        catch (error) {
            this.onFailure(error);
            throw error;
        }
    }
    onSuccess() {
        if (this.state === CircuitState.HALF_OPEN) {
            this.successCount++;
            if (this.successCount >= this.config.successThreshold) {
                this.reset();
            }
        }
        else {
            this.failureCount = 0;
        }
    }
    onFailure(error) {
        this.failureCount++;
        this.lastFailureTime = new Date();
        if (this.state === CircuitState.HALF_OPEN || this.failureCount >= this.config.failureThreshold) {
            this.open();
        }
    }
    open() {
        this.state = CircuitState.OPEN;
        this.nextAttempt = new Date(Date.now() + this.config.timeout);
    }
    reset() {
        this.state = CircuitState.CLOSED;
        this.failureCount = 0;
        this.successCount = 0;
        this.lastFailureTime = undefined;
        this.nextAttempt = new Date();
    }
    getStatus() {
        return {
            name: this.name,
            state: this.state,
            failureCount: this.failureCount,
            successCount: this.successCount,
            nextAttempt: this.nextAttempt,
            lastFailureTime: this.lastFailureTime,
        };
    }
}
exports.CircuitBreaker = CircuitBreaker;
class CircuitOpenError extends Error {
    constructor(message) {
        super(message);
        this.name = 'CircuitOpenError';
    }
}
exports.CircuitOpenError = CircuitOpenError;
//# sourceMappingURL=circuit-breaker.service.js.map