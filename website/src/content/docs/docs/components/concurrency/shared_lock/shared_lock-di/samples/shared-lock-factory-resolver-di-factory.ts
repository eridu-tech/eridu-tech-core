import { ProxySharedLockFactoryResolver } from "eridu-tech/shared-lock";

import { container } from "./container.js";
import { sharedLockFactoryResolverToken } from "./register-shared-lock-factory-resolver-provider.js";

import type { Adapters } from "./register-shared-lock-factory-resolver-provider.js";

export const sharedLockFactory = new ProxySharedLockFactoryResolver<Adapters>({
    get: () => {
        return container.resolveOrFail(sharedLockFactoryResolverToken);
    },
});

await container.init();
