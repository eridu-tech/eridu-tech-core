import { ProxyCacheResolver } from "eridu-tech/cache";

import { container } from "./container.js";
import { cacheResolverToken } from "./register-cache-resolver-provider.js";

import type { Adapters } from "./register-cache-resolver-provider.js";

export const cache = new ProxyCacheResolver<Adapters>({
    get: () => {
        return container.resolveOrFail(cacheResolverToken);
    },
});

await container.init();
