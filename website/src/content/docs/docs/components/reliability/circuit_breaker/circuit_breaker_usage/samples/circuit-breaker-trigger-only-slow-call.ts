import { CIRCUIT_BREAKER_TRIGGER } from "eridu-tech/circuit-breaker/contracts";

import { circuitBreakerFactory } from "./circuit-breaker-initial-config.js";

const circuitBreaker = circuitBreakerFactory.create("resource", {
    trigger: CIRCUIT_BREAKER_TRIGGER.ONLY_SLOW_CALL,
});
await circuitBreaker.runOrFail(async () => {
    // Call the external service
});
