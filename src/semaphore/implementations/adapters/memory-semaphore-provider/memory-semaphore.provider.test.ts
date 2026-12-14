import { beforeEach, describe, expect, test } from "vitest";

import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";
import { MemorySemaphoreAdapter } from "@/semaphore/implementations/adapters/memory-semaphore-adapter/_module-exports.js";
import { memorySemaphoreProvider } from "@/semaphore/implementations/adapters/memory-semaphore-provider/_module-exports.js";

describe(
    "function: memorySemaphoreProvider",
    { tags: ["Memory", "Implementations", "Semaphore"] },
    () => {
        let container: Container;

        beforeEach(() => {
            container = new Container({
                adapter: new EagerContainerAdapter(),
            });
        });

        test("Should register and resolve a memory semaphore adapter", async () => {
            const { memorySemaphore } = container.registerProvider(
                memorySemaphoreProvider(),
            );

            await container.init();

            const adapter = container.resolveOrFail(memorySemaphore);

            expect(adapter).toBeInstanceOf(MemorySemaphoreAdapter);
            expect(
                await adapter.acquire({
                    key: "key",
                    slotId: "slotId",
                    limit: 1,
                    ttl: null,
                }),
            ).toBe(true);

            await container.deInit();
        });
    },
);
