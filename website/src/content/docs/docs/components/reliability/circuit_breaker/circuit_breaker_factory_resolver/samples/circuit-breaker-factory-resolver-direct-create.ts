import { circuitBreakerFactoryResolver } from "./circuit-breaker-factory-resolver-initial-config.js";

// Uses the default adapter (memory)
await circuitBreakerFactoryResolver.create("a").runOrFail(async () => {
    // ... code to apply circuit-breaker logic
});
