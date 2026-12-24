import { createObserveModule } from '@nestjs/observe';

/**
 * Shared NestJS Observe module and instrumentation hook.
 * Import ObserveModule in AppModule and pass ObserveInstrument to NestFactory.create().
 */
export const { ObserveModule, ObserveInstrument } = createObserveModule();
