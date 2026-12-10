import {
    FileStorageResolver,
    ProxyFileStorageResolver,
} from "eridu-tech/file-storage";
import { container } from "./container.js";
import { fsFileStorageAdapter } from "./fs-file-storage-adapter.js";
import { memoryFileStorageAdapter } from "./memory-file-storage-adapter.js";

type Adapters = "memory" | "fs";

const fileStorageResolver = new FileStorageResolver<Adapters>({
    adapters: {
        memory: memoryFileStorageAdapter,
        fs: fsFileStorageAdapter,
    },
    defaultAdapter: "memory",
});

fileStorageResolver.init();

container.registerValue({
    token: FileStorageResolver,
    value: fileStorageResolver,
});

export const fileStorage = new ProxyFileStorageResolver<Adapters>({
    get: () => {
        return container.resolveOrFail(FileStorageResolver);
    },
});

await container.init();
