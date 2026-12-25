import { ProxyCircuitBreakerFactoryResolver } from "eridu-tech/circuit-breaker";

import { container } from "./container.js";
import { circuitBreakerFactoryResolverToken } from "./register-circuit-breaker-factory-resolver-provider.js";

import type { Adapters } from "./register-circuit-breaker-factory-resolver-provider.js";

export const circuitBreakerFactory = new ProxyCircuitBreakerFactoryResolver<Adapters>({
    get: () => {
        return container.resolveOrFail(circuitBreakerFactoryResolverToken);
    },
});

await container.init();
