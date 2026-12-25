import { fileStorageResolverProvider } from "eridu-tech/file-storage";
import { FsFileStorageAdapter } from "eridu-tech/file-storage/fs-file-storage-adapter";
import { MemoryFileStorageAdapter } from "eridu-tech/file-storage/memory-file-storage-adapter";
import { SignedFileStorageAdapter } from "eridu-tech/file-storage/signed-file-storage-adapter";

import { container } from "./container.js";

const memoryFileStorageAdapter = new SignedFileStorageAdapter({
    adapter: new MemoryFileStorageAdapter(),
    urlAdapter: {},
});

const fsFileStorageAdapter = new SignedFileStorageAdapter({
    adapter: new FsFileStorageAdapter({}),
    urlAdapter: {},
});

export type Adapters = "memory" | "fs";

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
