import { beforeEach, describe, expect, test } from "vitest";

import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";
import { NoOpSemaphoreAdapter } from "@/semaphore/implementations/adapters/no-op-semaphore-adapter/_module-exports.js";
import { noOpSemaphoreProvider } from "@/semaphore/implementations/adapters/no-op-semaphore-provider/_module-exports.js";

describe(
    "function: noOpSemaphoreProvider",
    { tags: ["Memory", "Implementations", "Semaphore"] },
    () => {
        let container: Container;

        beforeEach(() => {
            container = new Container({
                adapter: new EagerContainerAdapter(),
            });
        });

        test("Should register and resolve a no-op semaphore adapter", async () => {
            const { noOpSemaphore } = container.registerProvider(
                noOpSemaphoreProvider(),
            );

            await container.init();

            const adapter = container.resolveOrFail(noOpSemaphore);

            expect(adapter).toBeInstanceOf(NoOpSemaphoreAdapter);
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
