import { beforeEach, describe, expect, test } from "vitest";

import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";
import { ToSemaphoreAdapter } from "@/semaphore/implementations/adapters/to-semaphore-adapter/_module-exports.js";
import { toSemaphoreProvider } from "@/semaphore/implementations/adapters/to-semaphore-provider/_module-exports.js";
import { NoOpSharedLockAdapter } from "@/shared-lock/implementations/adapters/no-op-shared-lock-adapter/_module-exports.js";

describe(
    "function: toSemaphoreProvider",
    { tags: ["Memory", "Implementations", "Semaphore"] },
    () => {
        let container: Container;

        beforeEach(() => {
            container = new Container({
                adapter: new EagerContainerAdapter(),
            });
        });

        test("Should register and resolve a semaphore adapter from a shared lock adapter", async () => {
            const sharedLockToken = container.registerValue({
                label: "sharedLockAdapter",
                value: new NoOpSharedLockAdapter(),
            });
            const { toSemaphore } = container.registerProvider(
                toSemaphoreProvider({
                    sharedLockAdapter: sharedLockToken,
                }),
            );

            await container.init();

            const adapter = container.resolveOrFail(toSemaphore);

            expect(adapter).toBeInstanceOf(ToSemaphoreAdapter);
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
