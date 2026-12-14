import { beforeEach, describe, expect, test } from "vitest";

import { NoOpCacheAdapter } from "@/cache/implementations/adapters/no-op-cache-adapter/_module-exports.js";
import { noOpCacheProvider } from "@/cache/implementations/adapters/no-op-cache-provider/_module-exports.js";
import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";

describe(
    "function: noOpCacheProvider",
    { tags: ["Memory", "Implementations", "Cache"] },
    () => {
        let container: Container;

        beforeEach(() => {
            container = new Container({
                adapter: new EagerContainerAdapter(),
            });
        });

        test("Should register and resolve a no-op cache adapter", async () => {
            const { noOpCache } =
                container.registerProvider(noOpCacheProvider<number>());

            await container.init();

            const adapter = container.resolveOrFail(noOpCache);

            expect(adapter).toBeInstanceOf(NoOpCacheAdapter);
            expect(await adapter.get("key")).toBeNull();

            await container.deInit();
        });
    },
);
