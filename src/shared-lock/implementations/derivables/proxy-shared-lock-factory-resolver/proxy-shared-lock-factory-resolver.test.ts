import { beforeEach, describe, expect, test, vi } from "vitest";

import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";
import { SuperJsonSerde } from "@/serde/implementations/adapters/super-json-serde/_module-exports.js";
import { MemorySharedLockAdapter } from "@/shared-lock/implementations/adapters/memory-shared-lock-adapter/_module-exports.js";
import { ProxySharedLockFactoryResolver } from "@/shared-lock/implementations/derivables/proxy-shared-lock-factory-resolver/proxy-shared-lock-factory-resolver.js";
import { SharedLockFactoryResolver } from "@/shared-lock/implementations/derivables/shared-lock-factory-resolver/shared-lock-factory-resolver.js";
import { sharedLockFactorySerdeTestSuite } from "@/shared-lock/implementations/test-utilities/_module-exports.js";

import type { Mock } from "vitest";

import type { IFlexibleSerde } from "@/serde/contracts/flexible-serde.contract.js";
import type {
    ISharedLockAdapter,
    ISharedLockFactory,
    ISharedLockFactoryResolver,
} from "@/shared-lock/contracts/_module-exports.js";

describe(
    "class: ProxySharedLockFactoryResolver",
    { tags: ["Memory", "Derivables", "Implementations", "SharedLock"] },
    () => {
        type Adapters = "adapter1" | "adapter2";
        let sharedLockFactory: ISharedLockFactoryResolver<Adapters> &
            ISharedLockFactory;
        let container: Container;
        let acquireWriter1: Mock<ISharedLockAdapter["acquireWriter"]>;
        let acquireWriter2: Mock<ISharedLockAdapter["acquireWriter"]>;
        let serde: IFlexibleSerde;

        beforeEach(async () => {
            vi.restoreAllMocks();
            vi.clearAllMocks();

            const adapter1 = new MemorySharedLockAdapter();
            acquireWriter1 = vi.spyOn(adapter1, "acquireWriter");

            const adapter2 = new MemorySharedLockAdapter();
            acquireWriter2 = vi.spyOn(adapter2, "acquireWriter");

            container = new Container({
                adapter: new EagerContainerAdapter(),
            });
            serde = new SuperJsonSerde();
            const token = container.registerFactory({
                label: "sharedLockFactoryResolver",
                factory: () => {
                    return new SharedLockFactoryResolver<Adapters>({
                        adapters: {
                            adapter1,
                            adapter2,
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
            sharedLockFactory = new ProxySharedLockFactoryResolver<Adapters>({
                get: () => {
                    return container.resolveOrFail(token);
                },
            });

            await container.init();
        });

        test("Default adapter:", async () => {
            const key = "a";
            const lockId = "1";
            const limit = 2;
            await sharedLockFactory
                .create(key, { limit, lockId, ttl: null })
                .acquireWriter();

            const args: Parameters<ISharedLockAdapter["acquireWriter"]> = [
                key,
                lockId,
                null,
            ];

            expect(acquireWriter1).toHaveBeenCalledExactlyOnceWith(...args);
            expect(acquireWriter2).not.toHaveBeenCalled();
        });
        test("Adapter 1:", async () => {
            const key = "a";
            const lockId = "1";
            const limit = 2;
            await sharedLockFactory
                .use("adapter1")
                .create(key, { limit, lockId, ttl: null })
                .acquireWriter();

            const args: Parameters<ISharedLockAdapter["acquireWriter"]> = [
                key,
                lockId,
                null,
            ];

            expect(acquireWriter1).toHaveBeenCalledExactlyOnceWith(...args);
            expect(acquireWriter2).not.toHaveBeenCalled();
        });
        test("Adapter 2:", async () => {
            const key = "a";
            const lockId = "1";
            const limit = 2;
            await sharedLockFactory
                .use("adapter2")
                .create(key, { limit, lockId, ttl: null })
                .acquireWriter();

            const args: Parameters<ISharedLockAdapter["acquireWriter"]> = [
                key,
                lockId,
                null,
            ];

            expect(acquireWriter2).toHaveBeenCalledExactlyOnceWith(...args);
            expect(acquireWriter1).not.toHaveBeenCalled();
        });

        sharedLockFactorySerdeTestSuite({
            createSharedLockFactory: () => {
                return {
                    sharedLockFactory,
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
