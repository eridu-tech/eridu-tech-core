import { circuitBreakerFactoryResolver } from "./circuit-breaker-factory-resolver-initial-config.js";

// Clears every circuit breaker stored by the default adapter
await circuitBreakerFactoryResolver.clear();

// Clears every circuit breaker stored by the redis adapter
await circuitBreakerFactoryResolver.use("redis").clear();
