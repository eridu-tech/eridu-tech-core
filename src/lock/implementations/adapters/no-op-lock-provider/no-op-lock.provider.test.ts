import { beforeEach, describe, expect, test } from "vitest";

import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";
import { NoOpLockAdapter } from "@/lock/implementations/adapters/no-op-lock-adapter/_module-exports.js";
import { noOpLockProvider } from "@/lock/implementations/adapters/no-op-lock-provider/_module-exports.js";

describe(
    "function: noOpLockProvider",
    { tags: ["Memory", "Implementations", "Lock"] },
    () => {
        let container: Container;

        beforeEach(() => {
            container = new Container({
                adapter: new EagerContainerAdapter(),
            });
        });

        test("Should register and resolve a no-op lock adapter", async () => {
            const { noOpLock } = container.registerProvider(noOpLockProvider());

            await container.init();

            const adapter = container.resolveOrFail(noOpLock);

            expect(adapter).toBeInstanceOf(NoOpLockAdapter);
            expect(await adapter.acquire("key", "lockId", null)).toBe(true);

            await container.deInit();
        });
    },
);
