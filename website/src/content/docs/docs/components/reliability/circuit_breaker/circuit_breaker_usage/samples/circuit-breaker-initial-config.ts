import { CircuitBreakerFactory } from "eridu-tech/circuit-breaker";
import { MemoryCircuitBreakerAdapter } from "eridu-tech/circuit-breaker/memory-circuit-breaker-adapter";

export const circuitBreakerFactory = new CircuitBreakerFactory({
    // You can provide default settings
    // You can choose the adapter to use
    adapter: new MemoryCircuitBreakerAdapter(),
});

await circuitBreakerFactory.init();
