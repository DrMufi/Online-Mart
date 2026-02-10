import { Module, Global } from '@nestjs/common';
import { CacheService } from './cache.service';
import { CircuitBreakerService } from './circuit-breaker.service';

@Global()
@Module({
  providers: [
    CacheService,
    CircuitBreakerService,
  ],
  exports: [
    CacheService,
    CircuitBreakerService,
  ],
})
export class CacheModule {}
