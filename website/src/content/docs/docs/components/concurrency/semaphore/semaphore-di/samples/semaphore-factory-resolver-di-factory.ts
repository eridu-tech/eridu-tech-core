import { ProxySemaphoreFactoryResolver } from "eridu-tech/semaphore";

import { container } from "./container.js";
import { semaphoreFactoryResolverToken } from "./register-semaphore-factory-resolver-provider.js";

import type { Adapters } from "./register-semaphore-factory-resolver-provider.js";

export const semaphoreFactory = new ProxySemaphoreFactoryResolver<Adapters>({
    get: () => {
        return container.resolveOrFail(semaphoreFactoryResolverToken);
    },
});

await container.init();
