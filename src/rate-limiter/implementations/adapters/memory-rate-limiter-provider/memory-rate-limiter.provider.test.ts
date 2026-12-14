import { beforeEach, describe, expect, test } from "vitest";

import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";
import { MemoryRateLimiterAdapter } from "@/rate-limiter/implementations/adapters/memory-rate-limiter-adapter/_module-exports.js";
import { memoryRateLimiterProvider } from "@/rate-limiter/implementations/adapters/memory-rate-limiter-provider/_module-exports.js";

describe(
    "function: memoryRateLimiterProvider",
    { tags: ["Memory", "Implementations", "RateLimiter"] },
    () => {
        let container: Container;

        beforeEach(() => {
            container = new Container({
                adapter: new EagerContainerAdapter(),
            });
        });

        test("Should register and resolve a memory rate limiter adapter", async () => {
            const { memoryRateLimiter } = container.registerProvider(
                memoryRateLimiterProvider(),
            );

            await container.init();

            const adapter = container.resolveOrFail(memoryRateLimiter);
            const state = await adapter.updateState("key", 1);

            expect(adapter).toBeInstanceOf(MemoryRateLimiterAdapter);
            expect(state.success).toBe(true);

            await container.deInit();
        });
    },
);
