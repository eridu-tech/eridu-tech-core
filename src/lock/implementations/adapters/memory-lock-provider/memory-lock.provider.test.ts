import { beforeEach, describe, expect, test } from "vitest";

import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";
import { MemoryLockAdapter } from "@/lock/implementations/adapters/memory-lock-adapter/_module-exports.js";
import { memoryLockProvider } from "@/lock/implementations/adapters/memory-lock-provider/_module-exports.js";

describe(
    "function: memoryLockProvider",
    { tags: ["Memory", "Implementations", "Lock"] },
    () => {
        let container: Container;

        beforeEach(() => {
            container = new Container({
                adapter: new EagerContainerAdapter(),
            });
        });

        test("Should register and resolve a memory lock adapter", async () => {
            const { memoryLock } =
                container.registerProvider(memoryLockProvider());

            await container.init();

            const adapter = container.resolveOrFail(memoryLock);

            expect(adapter).toBeInstanceOf(MemoryLockAdapter);
            expect(await adapter.acquire("key", "lockId", null)).toBe(true);

            await container.deInit();
        });
    },
);
