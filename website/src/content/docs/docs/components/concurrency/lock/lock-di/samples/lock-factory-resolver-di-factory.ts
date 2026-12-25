import { ProxyLockFactoryResolver } from "eridu-tech/lock";

import { container } from "./container.js";
import { lockFactoryResolverToken } from "./register-lock-factory-resolver-provider.js";

import type { Adapters } from "./register-lock-factory-resolver-provider.js";

export const lockFactory = new ProxyLockFactoryResolver<Adapters>({
    get: () => {
        return container.resolveOrFail(lockFactoryResolverToken);
    },
});

await container.init();
