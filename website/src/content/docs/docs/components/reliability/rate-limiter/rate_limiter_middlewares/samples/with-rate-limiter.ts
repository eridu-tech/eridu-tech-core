import { use } from "eridu-tech/middleware";
import { withRateLimiterFactory } from "eridu-tech/rate-limiter/middlewares";

import { rateLimiterFactoryResolver } from "./rate-limiter.js";

const withRateLimiter = withRateLimiterFactory(rateLimiterFactoryResolver);

const fetchHandler = async (request: Request): Promise<Response> => {
    // ... handle the request
    return new Response("OK");
};

// Wrap with rate limiter using the default adapter (`memory`) — max 10 calls per window
const rateLimitedCall = use(
    fetchHandler,
    withRateLimiter({
        key: ([req]) => `api:${String(req.headers.get("x-ip"))}`,
        limit: 10,
    }),
);

// Wrap with rate limiter using a specific adapter (`redis`)
const rateLimitedCallOnRedis = use(
    fetchHandler,
    withRateLimiter.use("redis")({
        key: ([req]) => `api:${String(req.headers.get("x-ip"))}`,
        limit: 10,
    }),
);

await rateLimitedCall(
    new Request("/url", {
        method: "POST",
    }),
);

await rateLimitedCallOnRedis(
    new Request("/url", {
        method: "POST",
    }),
);
