import { beforeEach, describe, expect, test } from "vitest";

import { MemoryCacheAdapter } from "@/cache/implementations/adapters/memory-cache-adapter/_module-exports.js";
import { memoryCacheProvider } from "@/cache/implementations/adapters/memory-cache-provider/_module-exports.js";
import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";

describe(
    "function: memoryCacheProvider",
    { tags: ["Memory", "Implementations", "Cache"] },
    () => {
        let container: Container;

        beforeEach(() => {
            container = new Container({
                adapter: new EagerContainerAdapter(),
            });
        });

        test("Should register and resolve a memory cache adapter", async () => {
            const { memoryCache } = container.registerProvider(
                memoryCacheProvider<number>(),
            );

            await container.init();

            const adapter = container.resolveOrFail(memoryCache);
            await adapter.put("key", 1, null);

            expect(adapter).toBeInstanceOf(MemoryCacheAdapter);
            expect(await adapter.get("key")).toBe(1);

            await container.deInit();
        });
    },
);
