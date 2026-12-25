import { ProxyFileStorageResolver } from "eridu-tech/file-storage";

import { container } from "./container.js";
import { fileStorageResolverToken } from "./register-file-storage-resolver-provider.js";

import type { Adapters } from "./register-file-storage-resolver-provider.js";

export const fileStorage = new ProxyFileStorageResolver<Adapters>({
    get: () => {
        return container.resolveOrFail(fileStorageResolverToken);
    },
});

await container.init();
