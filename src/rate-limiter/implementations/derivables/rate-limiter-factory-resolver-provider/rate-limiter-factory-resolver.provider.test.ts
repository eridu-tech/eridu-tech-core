import { beforeEach, describe, expect, test } from "vitest";

import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";
import { NoOpRateLimiterAdapter } from "@/rate-limiter/implementations/adapters/no-op-rate-limiter-adapter/_module-exports.js";
import { RateLimiterFactoryResolver } from "@/rate-limiter/implementations/derivables/rate-limiter-factory-resolver/_module.js";
import { rateLimiterFactoryResolverProvider } from "@/rate-limiter/implementations/derivables/rate-limiter-factory-resolver-provider/rate-limiter-factory-resolver.provider.js";

describe(
    "function: rateLimiterFactoryResolverProvider",
    { tags: ["Memory", "Derivables", "RateLimiter"] },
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

            const resolver = container.resolveOrFail(
                rateLimiterFactoryResolver,
            );

            expect(resolver).toBeInstanceOf(RateLimiterFactoryResolver);

            const factory = resolver.use();

            expect(factory).toBeDefined();

            await container.deInit();
        });
    },
);
