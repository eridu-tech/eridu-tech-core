import { beforeEach, describe, expect, test } from "vitest";

import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";
import { NoOpRateLimiterAdapter } from "@/rate-limiter/implementations/adapters/no-op-rate-limiter-adapter/_module-exports.js";
import { noOpRateLimiterProvider } from "@/rate-limiter/implementations/adapters/no-op-rate-limiter-provider/_module-exports.js";

describe(
    "function: noOpRateLimiterProvider",
    { tags: ["Memory", "Implementations", "RateLimiter"] },
    () => {
        let container: Container;

        beforeEach(() => {
            container = new Container({
                adapter: new EagerContainerAdapter(),
            });
        });

        test("Should register and resolve a no-op rate limiter adapter", async () => {
            const { noOpRateLimiter } = container.registerProvider(
                noOpRateLimiterProvider(),
            );

            await container.init();

            const adapter = container.resolveOrFail(noOpRateLimiter);
            const state = await adapter.updateState("key", 1);

            expect(adapter).toBeInstanceOf(NoOpRateLimiterAdapter);
            expect(state.success).toBe(true);

            await container.deInit();
        });
    },
);
