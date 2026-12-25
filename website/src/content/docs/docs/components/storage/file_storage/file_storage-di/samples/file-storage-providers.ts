import { fileStorageResolverProvider } from "eridu-tech/file-storage";
import { fsFileStorageProvider } from "eridu-tech/file-storage/fs-file-storage-adapter";
import { memoryFileStorageProvider } from "eridu-tech/file-storage/memory-file-storage-adapter";
import { signedFileStorageProvider } from "eridu-tech/file-storage/signed-file-storage-adapter";

import { container } from "./container.js";

type Adapters = "memory" | "fs";

const { memoryFileStorage } = container.registerProvider(memoryFileStorageProvider());
const { fsFileStorage } = container.registerProvider(fsFileStorageProvider());

const { signedFileStorage: memorySignedFileStorage } = container.registerProvider(
    signedFileStorageProvider({
        adapter: memoryFileStorage,
        urlAdapter: {},
    }),
);

const { signedFileStorage: fsSignedFileStorage } = container.registerProvider(
    signedFileStorageProvider({
        adapter: fsFileStorage,
        urlAdapter: {},
    }),
);

export const { fileStorageResolver } = container.registerProvider(
    fileStorageResolverProvider<Adapters>({
        adapters: {
            memory: memorySignedFileStorage,
            fs: fsSignedFileStorage,
        },
        defaultAdapter: "memory",
    }),
);

await container.init();
