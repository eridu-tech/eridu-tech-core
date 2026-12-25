import { beforeEach, describe, expect, test } from "vite-plus/test";

import { EagerContainerAdapter } from "@/di/impl/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/impl/core/_module-exports.js";
import { NoOpRateLimiterAdapter } from "@/rate-limiter/impl/adapters/no-op-rate-limiter-adapter/_module-exports.js";
import { rateLimiterFactoryResolverProvider } from "@/rate-limiter/impl/core/rate-limiter-factory-resolver-provider/rate-limiter-factory.resolver.provider.js";
import { RateLimiterFactoryResolver } from "@/rate-limiter/impl/core/rate-limiter-factory-resolver/_module.js";

describe(
    "function: rateLimiterFactoryResolverProvider",
    { tags: ["Memory", "Core", "Impl", "RateLimiter"] },
    () => {
        let container: Container;

        beforeEach(() => {
            container = new Container({
                adapter: new EagerContainerAdapter(),
            });
        });

        test("Should register and initialize a resolver from tokenized adapters", async () => {
            const adapterToken = container.registerValue({
                label: "primaryAdapter",
                value: new NoOpRateLimiterAdapter(),
            });
            const { rateLimiterFactoryResolver } = container.registerProvider(
                rateLimiterFactoryResolverProvider({
                    adapters: {
                        primary: adapterToken,
                    },
                    defaultAdapter: "primary",
                }),
            );

            await container.init();

            const resolver = container.resolveOrFail(rateLimiterFactoryResolver);

            expect(resolver).toBeInstanceOf(RateLimiterFactoryResolver);

            const factory = resolver.use();

            expect(factory).toBeDefined();

            await container.deInit();
        });
    },
);
