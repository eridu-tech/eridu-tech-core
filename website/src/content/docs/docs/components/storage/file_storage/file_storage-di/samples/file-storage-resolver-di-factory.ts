import { ProxyFileStorageResolver, fileStorageResolverProvider } from "eridu-tech/file-storage";

import { container } from "./container.js";
import { fsFileStorageAdapter } from "./fs-file-storage-adapter.js";
import { memoryFileStorageAdapter } from "./memory-file-storage-adapter.js";

type Adapters = "memory" | "fs";

const memory = container.registerValue({
    label: "memoryFileStorageAdapter",
    value: memoryFileStorageAdapter,
});

const fs = container.registerValue({
    label: "fsFileStorageAdapter",
    value: fsFileStorageAdapter,
});

export const { fileStorageResolver: fileStorageResolverToken } = container.registerProvider(
    fileStorageResolverProvider<Adapters>({
        adapters: {
            memory,
            fs,
        },
        defaultAdapter: "memory",
    }),
);

export const fileStorage = new ProxyFileStorageResolver<Adapters>({
    get: () => {
        return container.resolveOrFail(fileStorageResolverToken);
    },
});

await container.init();
