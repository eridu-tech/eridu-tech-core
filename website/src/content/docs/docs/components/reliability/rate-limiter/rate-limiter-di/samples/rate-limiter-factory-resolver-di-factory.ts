import { ProxyRateLimiterFactoryResolver } from "eridu-tech/rate-limiter";

import { container } from "./container.js";
import { rateLimiterFactoryResolverToken } from "./register-rate-limiter-factory-resolver-provider.js";

import type { Adapters } from "./register-rate-limiter-factory-resolver-provider.js";

export const rateLimiterFactory = new ProxyRateLimiterFactoryResolver<Adapters>({
    get: () => {
        return container.resolveOrFail(rateLimiterFactoryResolverToken);
    },
});

await container.init();
