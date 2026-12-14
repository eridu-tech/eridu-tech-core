import { beforeEach, describe, expect, test } from "vitest";

import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";
import { NoOpSharedLockAdapter } from "@/shared-lock/implementations/adapters/no-op-shared-lock-adapter/_module-exports.js";
import { noOpSharedLockProvider } from "@/shared-lock/implementations/adapters/no-op-shared-lock-provider/_module-exports.js";

describe(
    "function: noOpSharedLockProvider",
    { tags: ["Memory", "Implementations", "SharedLock"] },
    () => {
        let container: Container;

        beforeEach(() => {
            container = new Container({
                adapter: new EagerContainerAdapter(),
            });
        });

        test("Should register and resolve a no-op shared lock adapter", async () => {
            const { noOpSharedLock } = container.registerProvider(
                noOpSharedLockProvider(),
            );

            await container.init();

            const adapter = container.resolveOrFail(noOpSharedLock);

            expect(adapter).toBeInstanceOf(NoOpSharedLockAdapter);
            expect(await adapter.acquireWriter("key", "lockId", null)).toBe(
                true,
            );

            await container.deInit();
        });
    },
);
