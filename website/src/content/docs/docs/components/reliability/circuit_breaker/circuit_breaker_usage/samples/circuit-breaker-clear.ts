import { circuitBreakerFactory } from "./circuit-breaker-initial-config.js";

await circuitBreakerFactory.clear();
