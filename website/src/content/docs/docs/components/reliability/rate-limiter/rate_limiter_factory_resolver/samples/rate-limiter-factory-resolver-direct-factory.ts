import { rateLimiterFactoryResolver } from "./rate-limiter-factory-resolver-initial-config.js";

// Uses the default adapter ("memory").
const rateLimiter = rateLimiterFactoryResolver.create("a", {
    limit: 10,
});

// Clears every rate-limiter entry of the default adapter.
await rateLimiterFactoryResolver.clear();

console.log(rateLimiter.key);
