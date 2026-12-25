import { TimeSpan } from "eridu-tech/time-span";

import { circuitBreakerFactory } from "./circuit-breaker-initial-config.js";

const circuitBreaker = circuitBreakerFactory.create("resource", {
    slowCallTime: TimeSpan.fromSeconds(1),
});
await circuitBreaker.runOrFail(async () => {
    // Call the external service
});
