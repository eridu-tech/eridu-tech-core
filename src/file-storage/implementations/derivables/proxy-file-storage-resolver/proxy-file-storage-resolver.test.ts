import { beforeEach, describe, expect, test, vi } from "vite-plus/test";

import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";
import { MemoryFileStorageAdapter } from "@/file-storage/implementations/adapters/memory-file-storage-adapter/_module-exports.js";
import { SignedFileStorageAdapter } from "@/file-storage/implementations/adapters/signed-file-storage-adapter/_module-exports.js";
import { NoOpFileUrlAdapter } from "@/file-storage/implementations/adapters/signed-file-storage-adapter/no-op-file-url-adapter.js";
import { FileStorageResolver } from "@/file-storage/implementations/derivables/file-storage-resolver/file-storage-resolver.js";
import { ProxyFileStorageResolver } from "@/file-storage/implementations/derivables/proxy-file-storage-resolver/proxy-file-storage-resolver.js";
import { fileStorageSerdeTestSuite } from "@/file-storage/implementations/test-utilities/_module-exports.js";
import { SuperJsonSerde } from "@/serde/implementations/adapters/super-json-serde/_module-exports.js";

import type { Mock } from "vite-plus/test";

import type {
    IFileStorage,
    IFileStorageResolver,
    ISignedFileStorageAdapter,
} from "@/file-storage/contracts/_module-exports.js";
import type { IFlexibleSerde } from "@/serde/contracts/_module-exports.js";

describe(
    "class: ProxyFileStorageResolver",
    { tags: ["Memory", "Derivables", "Implementations", "FileStorage"] },
    () => {
        type Adapters = "adapter1" | "adapter2";
        let fileStorage: IFileStorageResolver<Adapters> & IFileStorage;
        let container: Container;
        let exists1: Mock<ISignedFileStorageAdapter["exists"]>;
        let exists2: Mock<ISignedFileStorageAdapter["exists"]>;
        let serde: IFlexibleSerde;

        beforeEach(async () => {
            vi.restoreAllMocks();
            vi.clearAllMocks();

            const adapter1 = new MemoryFileStorageAdapter();
            exists1 = vi.spyOn(adapter1, "exists");

            const adapter2 = new MemoryFileStorageAdapter();
            exists2 = vi.spyOn(adapter2, "exists");

            container = new Container({
                adapter: new EagerContainerAdapter(),
            });
            serde = new SuperJsonSerde();
            const token = container.registerFactory({
                label: "fileStorageResolver",
                factory: () => {
                    return new FileStorageResolver<Adapters>({
                        adapters: {
                            adapter1: new SignedFileStorageAdapter({
                                adapter: adapter1,
                                urlAdapter: new NoOpFileUrlAdapter(),
                            }),
                            adapter2: new SignedFileStorageAdapter({
                                adapter: adapter2,
                                urlAdapter: new NoOpFileUrlAdapter(),
                            }),
                        },
                        defaultAdapter: "adapter1",
                        serde,
                    });
                },
                onAfterInit: (factory) => {
                    factory.init();
                },
                deps: {},
            });
            fileStorage = new ProxyFileStorageResolver<Adapters>({
                get: () => {
                    return container.resolveOrFail(token);
                },
            });

            await container.init();
        });

        test("Default adapter:", async () => {
            const key = "a";
            await fileStorage.create(key).exists();

            const args: Parameters<ISignedFileStorageAdapter["exists"]> = [key];

            expect(exists1).toHaveBeenCalledExactlyOnceWith(...args);
            expect(exists2).not.toHaveBeenCalled();
        });
        test("Adapter 1:", async () => {
            const key = "a";
            await fileStorage.use("adapter1").create(key).exists();

            const args: Parameters<ISignedFileStorageAdapter["exists"]> = [key];

            expect(exists1).toHaveBeenCalledExactlyOnceWith(...args);
            expect(exists2).not.toHaveBeenCalled();
        });
        test("Adapter 2:", async () => {
            const key = "a";
            await fileStorage.use("adapter2").create(key).exists();

            const args: Parameters<ISignedFileStorageAdapter["exists"]> = [key];

            expect(exists2).toHaveBeenCalledExactlyOnceWith(...args);
            expect(exists1).not.toHaveBeenCalled();
        });

        fileStorageSerdeTestSuite({
            createFileStorage: () => {
                return {
                    fileStorage,
                    serde,
                };
            },
            beforeEach,
            describe,
            expect,
            test,
        });
    },
);
