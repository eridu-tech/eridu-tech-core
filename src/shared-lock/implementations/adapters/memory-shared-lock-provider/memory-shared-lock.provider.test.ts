import { beforeEach, describe, expect, test } from "vitest";

import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";
import { MemorySharedLockAdapter } from "@/shared-lock/implementations/adapters/memory-shared-lock-adapter/_module-exports.js";
import { memorySharedLockProvider } from "@/shared-lock/implementations/adapters/memory-shared-lock-provider/_module-exports.js";

describe(
    "function: memorySharedLockProvider",
    { tags: ["Memory", "Implementations", "SharedLock"] },
    () => {
        let container: Container;

        beforeEach(() => {
            container = new Container({
                adapter: new EagerContainerAdapter(),
            });
        });

        test("Should register and resolve a memory shared lock adapter", async () => {
            const { memorySharedLock } = container.registerProvider(
                memorySharedLockProvider(),
            );

            await container.init();

            const adapter = container.resolveOrFail(memorySharedLock);

            expect(adapter).toBeInstanceOf(MemorySharedLockAdapter);
            expect(await adapter.acquireWriter("key", "lockId", null)).toBe(
                true,
            );

            await container.deInit();
        });
    },
);
