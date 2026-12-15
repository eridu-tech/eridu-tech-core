import { beforeEach, describe, expect, test, vi } from "vitest";

import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";
import { MemorySemaphoreAdapter } from "@/semaphore/implementations/adapters/memory-semaphore-adapter/_module-exports.js";
import { ProxySemaphoreFactoryResolver } from "@/semaphore/implementations/derivables/proxy-semaphore-factory-resolver/proxy-semaphore-factory-resolver.js";
import { SemaphoreFactoryResolver } from "@/semaphore/implementations/derivables/semaphore-factory-resolver/semaphore-factory-resolver.js";
import { semaphoreFactorySerdeTestSuite } from "@/semaphore/implementations/test-utilities/_module-exports.js";
import { SuperJsonSerde } from "@/serde/implementations/adapters/super-json-serde/_module-exports.js";

import type { Mock } from "vitest";

import type {
    ISemaphoreAdapter,
    ISemaphoreFactory,
    ISemaphoreFactoryResolver,
} from "@/semaphore/contracts/_module-exports.js";
import type { IFlexibleSerde } from "@/serde/contracts/_module-exports.js";

describe(
    "class: ProxySemaphoreFactoryResolver",
    { tags: ["Memory", "Derivables", "Implementations", "Semaphore"] },
    () => {
        type Adapters = "adapter1" | "adapter2";
        let semaphoreFactory: ISemaphoreFactoryResolver<Adapters> &
            ISemaphoreFactory;
        let container: Container;
        let acquire1: Mock<ISemaphoreAdapter["acquire"]>;
        let acquire2: Mock<ISemaphoreAdapter["acquire"]>;
        let serde: IFlexibleSerde;

        beforeEach(async () => {
            vi.restoreAllMocks();
            vi.clearAllMocks();

            const adapter1 = new MemorySemaphoreAdapter();
            acquire1 = vi.spyOn(adapter1, "acquire");

            const adapter2 = new MemorySemaphoreAdapter();
            acquire2 = vi.spyOn(adapter2, "acquire");

            container = new Container({
                adapter: new EagerContainerAdapter(),
            });
            serde = new SuperJsonSerde();
            const token = container.registerFactory({
                label: "semaphoreFactoryResolver",
                factory: () => {
                    return new SemaphoreFactoryResolver<Adapters>({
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
            semaphoreFactory = new ProxySemaphoreFactoryResolver<Adapters>({
                get: () => {
                    return container.resolveOrFail(token);
                },
            });

            await container.init();
        });

        test("Default adapter:", async () => {
            const key = "a";
            const slotId = "1";
            const limit = 2;
            await semaphoreFactory
                .create(key, { limit, slotId, ttl: null })
                .acquire();

            const args: Parameters<ISemaphoreAdapter["acquire"]> = [
                {
                    key,
                    slotId,
                    limit,
                    ttl: null,
                },
            ];

            expect(acquire1).toHaveBeenCalledExactlyOnceWith(...args);
            expect(acquire2).not.toHaveBeenCalled();
        });
        test("Adapter 1:", async () => {
            const key = "a";
            const slotId = "1";
            const limit = 2;
            await semaphoreFactory
                .use("adapter1")
                .create(key, { limit, slotId, ttl: null })
                .acquire();

            const args: Parameters<ISemaphoreAdapter["acquire"]> = [
                {
                    key,
                    slotId,
                    limit,
                    ttl: null,
                },
            ];

            expect(acquire1).toHaveBeenCalledExactlyOnceWith(...args);
            expect(acquire2).not.toHaveBeenCalled();
        });
        test("Adapter 2:", async () => {
            const key = "a";
            const slotId = "1";
            const limit = 2;
            await semaphoreFactory
                .use("adapter2")
                .create(key, { limit, slotId, ttl: null })
                .acquire();

            const args: Parameters<ISemaphoreAdapter["acquire"]> = [
                {
                    key,
                    slotId,
                    limit,
                    ttl: null,
                },
            ];

            expect(acquire2).toHaveBeenCalledExactlyOnceWith(...args);
            expect(acquire1).not.toHaveBeenCalled();
        });

        semaphoreFactorySerdeTestSuite({
            createSemaphoreFactory: () => {
                return {
                    semaphoreFactory,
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
