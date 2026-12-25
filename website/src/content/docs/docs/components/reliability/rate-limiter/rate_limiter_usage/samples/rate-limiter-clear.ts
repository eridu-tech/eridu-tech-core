import { rateLimiterFactory } from "./rate-limiter-factory-initial-config.js";

// Remove every rate-limiter entry managed by the adapter.
await rateLimiterFactory.clear();
