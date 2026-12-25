import { ProxyLogResolver } from "eridu-tech/log";

import { container } from "./container.js";
import { logResolverToken } from "./register-log-resolver-provider.js";

import type { Adapters } from "./register-log-resolver-provider.js";

export const log = new ProxyLogResolver<Adapters>({
    get: () => {
        return container.resolveOrFail(logResolverToken);
    },
});

await container.init();
