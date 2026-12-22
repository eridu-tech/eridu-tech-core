import { beforeEach, describe, expect, test } from "vite-plus/test";

import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";
import { NoOpFileStorageAdapter } from "@/file-storage/implementations/adapters/no-op-file-storage-adapter/_module-exports.js";
import { FileStorageResolver } from "@/file-storage/implementations/derivables/file-storage-resolver/_module.js";
import { fileStorageResolverProvider } from "@/file-storage/implementations/derivables/file-storage-resolver-provider/file-storage-resolver.provider.js";

describe(
    "function: fileStorageResolverProvider",
    { tags: ["Memory", "Derivables", "FileStorage"] },
    () => {
        let container: Container;

        beforeEach(() => {
            container = new Container({
                adapter: new EagerContainerAdapter(),
            });
        });

        test("Should register and initialize a resolver from tokenized adapters", async () => {
            const adapterToken = container.registerValue({
                label: "primaryAdapter",
                value: new NoOpFileStorageAdapter(),
            });
            const { fileStorageResolver } = container.registerProvider(
                fileStorageResolverProvider({
                    adapters: {
                        primary: adapterToken,
                    },
                    defaultAdapter: "primary",
                }),
            );

            await container.init();

            const resolver = container.resolveOrFail(fileStorageResolver);

            expect(resolver).toBeInstanceOf(FileStorageResolver);

            const storage = resolver.use();

            expect(storage).toBeDefined();

            await container.deInit();
        });
    },
);
