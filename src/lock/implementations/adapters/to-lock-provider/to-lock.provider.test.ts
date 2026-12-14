import { beforeEach, describe, expect, test } from "vitest";

import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";
import { ToLockAdapter } from "@/lock/implementations/adapters/to-lock-adapter/_module-exports.js";
import { toLockProvider } from "@/lock/implementations/adapters/to-lock-provider/_module-exports.js";
import { NoOpSharedLockAdapter } from "@/shared-lock/implementations/adapters/no-op-shared-lock-adapter/_module-exports.js";

describe(
    "function: toLockProvider",
    { tags: ["Memory", "Implementations", "Lock"] },
    () => {
        let container: Container;

        beforeEach(() => {
            container = new Container({
                adapter: new EagerContainerAdapter(),
            });
        });

        test("Should register and resolve a lock adapter from a shared lock adapter", async () => {
            const sharedLockToken = container.registerValue({
                label: "sharedLockAdapter",
                value: new NoOpSharedLockAdapter(),
            });
            const { toLock } = container.registerProvider(
                toLockProvider({
                    sharedLockAdapter: sharedLockToken,
                }),
            );

            await container.init();

            const adapter = container.resolveOrFail(toLock);

            expect(adapter).toBeInstanceOf(ToLockAdapter);
            expect(await adapter.acquire("key", "lockId", null)).toBe(true);

            await container.deInit();
        });
    },
);
